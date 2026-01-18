import { nanoid } from 'nanoid';
import type { ChangelogEntry, Domain, Importance } from '../types/index.js';
import type { NormalizedItem } from './parser.js';
import { generateContent } from './gemini.js';

/**
 * Source reliability scores (0-30 points)
 * Wire services and official sources score highest
 */
const SOURCE_RELIABILITY: Record<string, number> = {
    // Tier 1: Most reliable (25-30)
    'wikipedia': 30,
    'reuters': 28,
    'who': 28,
    'pubmed': 27,
    'arxiv': 25,
    // Tier 2: Very reliable (20-24)
    'hackernews': 22,
    'github': 22,
    // Tier 3: Reliable (15-19)
    'techcrunch': 18,
    'tldr': 17,
    'producthunt': 15,
};

/**
 * Calculate quality score for a changelog entry (0-100)
 */
function calculateQualityScore(
    item: NormalizedItem,
    importance: Importance,
    summaryLength: number
): number {
    let score = 50; // Base score

    // Source reliability (0-30 points)
    score += SOURCE_RELIABILITY[item.sourceName] ?? 10;

    // Freshness bonus (0-15 points)
    const ageHours = (Date.now() - item.publishedAt.getTime()) / (1000 * 60 * 60);
    if (ageHours < 6) score += 15;
    else if (ageHours < 24) score += 12;
    else if (ageHours < 48) score += 8;
    else if (ageHours < 168) score += 4; // 1 week

    // Importance bonus (0-10 points)
    if (importance === 'major') score += 10;
    else if (importance === 'notable') score += 5;

    // Content depth bonus (0-10 points)
    if (summaryLength > 150) score += 10;
    else if (summaryLength > 100) score += 6;
    else if (summaryLength > 50) score += 3;

    // Clamp to 0-100
    return Math.min(100, Math.max(0, score));
}

/**
 * Summarize items and create changelog entries
 */
export async function summarizeItems(
    items: NormalizedItem[]
): Promise<ChangelogEntry[]> {
    if (items.length === 0) return [];

    // Group by domain for better context
    const byDomain = groupByDomain(items);
    const entries: ChangelogEntry[] = [];

    for (const [domain, domainItems] of byDomain) {
        const domainEntries = await summarizeDomain(
            domain as Domain,
            domainItems
        );
        entries.push(...domainEntries);
    }

    // Sort by quality score descending
    entries.sort((a, b) => b.qualityScore - a.qualityScore);

    return entries;
}

/**
 * Summarize items for a single domain
 */
async function summarizeDomain(
    domain: Domain,
    items: NormalizedItem[]
): Promise<ChangelogEntry[]> {
    const prompt = `You are a news summarizer creating changelog entries for an AI knowledge update system.

For each item below, create a concise, factual changelog entry. Include:
1. A short title (max 80 chars)
2. A brief summary (max 200 chars)  
3. Category (e.g., Release, Funding, Discovery, Policy, Announcement)
4. Importance: major (significant global impact), notable (industry impact), or brief (minor update)

Items to summarize (domain: ${domain}):
${items.slice(0, 25).map((item, idx) => `${idx + 1}. ${item.title}\n   ${item.content.slice(0, 300)}\n   Source: ${item.sourceName} | URL: ${item.url}`).join('\n\n')}

Respond with a JSON array of objects with fields: title, summary, category, importance
Respond ONLY with valid JSON, no other text.`;

    try {
        const response = await generateContent(prompt);
        const cleaned = response.replace(/```json\n?|\n?```/g, '').trim();
        const results = JSON.parse(cleaned) as Array<{
            title: string;
            summary: string;
            category: string;
            importance: string;
        }>;

        return results.map((result, idx) => {
            const item = items[idx];
            if (!item) return null;

            const importance = validateImportance(result.importance);
            const summary = result.summary || item.content.slice(0, 200);
            const qualityScore = calculateQualityScore(item, importance, summary.length);

            return {
                id: nanoid(),
                domain,
                importance,
                category: result.category || 'Update',
                title: result.title || item.title,
                summary,
                sourceUrl: item.url,
                sourceName: item.sourceName,
                publishedAt: item.publishedAt.toISOString(),
                processedAt: new Date().toISOString(),
                qualityScore,
            };
        }).filter((e): e is ChangelogEntry => e !== null);
    } catch (error) {
        console.warn(`Summarization failed for ${domain}, using fallback:`, error);
        // Fallback: create basic entries without AI summarization
        return items.slice(0, 25).map((item) => {
            const importance = 'notable' as Importance;
            const summary = item.content.slice(0, 200);
            const qualityScore = calculateQualityScore(item, importance, summary.length);

            return {
                id: nanoid(),
                domain,
                importance,
                category: 'Update',
                title: item.title.slice(0, 80),
                summary,
                sourceUrl: item.url,
                sourceName: item.sourceName,
                publishedAt: item.publishedAt.toISOString(),
                processedAt: new Date().toISOString(),
                qualityScore,
            };
        });
    }
}

/**
 * Validate importance level
 */
function validateImportance(value: string): Importance {
    const normalized = value.toLowerCase();
    if (normalized === 'major' || normalized === 'notable' || normalized === 'brief') {
        return normalized;
    }
    return 'notable';
}

/**
 * Group items by domain
 */
function groupByDomain(items: NormalizedItem[]): Map<string, NormalizedItem[]> {
    const groups = new Map<string, NormalizedItem[]>();
    for (const item of items) {
        if (!groups.has(item.domain)) {
            groups.set(item.domain, []);
        }
        groups.get(item.domain)!.push(item);
    }
    return groups;
}
