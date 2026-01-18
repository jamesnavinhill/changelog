import type { Domain } from '../types/index.js';
import type { NormalizedItem } from './parser.js';
import { generateContent } from './gemini.js';

/**
 * Classify items into domains using Gemini
 */
export async function classifyItems(
    items: NormalizedItem[]
): Promise<NormalizedItem[]> {
    // For items that already have a clear domain from source, keep it
    // Only classify ambiguous items using Gemini

    const needsClassification = items.filter(
        (item) => !isKnownDomain(item.domain)
    );

    if (needsClassification.length === 0) {
        return items;
    }

    // Batch classify to save API calls
    const batchSize = 20;
    const classified = new Map<string, Domain>();

    for (let i = 0; i < needsClassification.length; i += batchSize) {
        const batch = needsClassification.slice(i, i + batchSize);
        const results = await classifyBatch(batch);

        for (const [id, domain] of results) {
            classified.set(id, domain);
        }
    }

    // Apply classifications
    return items.map((item) => {
        if (classified.has(item.id)) {
            return { ...item, domain: classified.get(item.id)! };
        }
        return item;
    });
}

/**
 * Check if domain is a known category
 */
function isKnownDomain(domain: string): domain is Domain {
    return ['tech', 'business', 'science', 'health', 'politics'].includes(domain);
}

/**
 * Classify a batch of items using Gemini
 */
async function classifyBatch(
    items: NormalizedItem[]
): Promise<Map<string, Domain>> {
    const prompt = `Classify each of the following news items into exactly one category: tech, business, science, health, or politics.

Return a JSON array with objects containing "id" and "domain" fields.

Items to classify:
${items.map((item, idx) => `${idx + 1}. [ID: ${item.id}] ${item.title}`).join('\n')}

Respond ONLY with valid JSON array, no other text.`;

    try {
        const response = await generateContent(prompt);
        const cleaned = response.replace(/```json\n?|\n?```/g, '').trim();
        const results = JSON.parse(cleaned) as Array<{ id: string; domain: string }>;

        const map = new Map<string, Domain>();
        for (const result of results) {
            if (isKnownDomain(result.domain)) {
                map.set(result.id, result.domain);
            }
        }
        return map;
    } catch (error) {
        console.warn('Classification failed, using fallback:', error);
        // Fallback: assign based on keywords
        return new Map(items.map((item) => [item.id, inferDomain(item.title)]));
    }
}

/**
 * Fallback domain inference from title keywords
 */
function inferDomain(title: string): Domain {
    const lowered = title.toLowerCase();

    if (/\b(ai|software|code|github|startup|app|developer|programming)\b/.test(lowered)) {
        return 'tech';
    }
    if (/\b(company|market|stock|ceo|billion|funding|ipo|earnings)\b/.test(lowered)) {
        return 'business';
    }
    if (/\b(research|study|paper|discovery|scientist|university)\b/.test(lowered)) {
        return 'science';
    }
    if (/\b(health|disease|treatment|medical|patient|drug|fda)\b/.test(lowered)) {
        return 'health';
    }
    if (/\b(government|election|president|congress|policy|vote|law)\b/.test(lowered)) {
        return 'politics';
    }

    return 'tech'; // Default for unclassified
}
