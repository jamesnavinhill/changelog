import type { RawSourceItem } from '../types/index.js';

/**
 * Normalized item after parsing
 */
export interface NormalizedItem {
    id: string;
    title: string;
    content: string;
    url: string;
    publishedAt: Date;
    sourceName: string;
    domain: string;
    hash: string; // For deduplication
}

/**
 * Parse and normalize raw source items into a consistent format
 */
export function parseItems(
    items: RawSourceItem[],
    sourceName: string
): NormalizedItem[] {
    return items.map((item, index) => {
        const title = cleanText(item.title);
        const content = cleanText(item.content);

        return {
            id: `${sourceName}-${index}-${Date.now()}`,
            title,
            content,
            url: item.url,
            publishedAt: new Date(item.publishedAt),
            sourceName,
            domain: (item.metadata?.source as string) ?? sourceName,
            hash: generateHash(title + content),
        };
    });
}

/**
 * Clean and normalize text
 */
function cleanText(text: string): string {
    return text
        .replace(/\s+/g, ' ') // Normalize whitespace
        .replace(/[\u200B-\u200D\uFEFF]/g, '') // Remove zero-width chars
        .trim();
}

/**
 * Generate a simple hash for deduplication
 */
function generateHash(text: string): string {
    let hash = 0;
    const normalized = text.toLowerCase().replace(/\s+/g, '');

    for (let i = 0; i < normalized.length; i++) {
        const char = normalized.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
    }

    return Math.abs(hash).toString(36);
}

/**
 * Calculate text similarity using Jaccard index
 */
export function textSimilarity(a: string, b: string): number {
    const wordsA = new Set(a.toLowerCase().split(/\s+/));
    const wordsB = new Set(b.toLowerCase().split(/\s+/));

    const intersection = new Set([...wordsA].filter((x) => wordsB.has(x)));
    const union = new Set([...wordsA, ...wordsB]);

    if (union.size === 0) return 0;
    return intersection.size / union.size;
}
