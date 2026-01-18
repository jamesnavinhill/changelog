import type { NormalizedItem } from './parser.js';
import { textSimilarity } from './parser.js';

/**
 * Deduplication result
 */
export interface DeduplicationResult {
    unique: NormalizedItem[];
    duplicates: NormalizedItem[];
    mergedCount: number;
}

/**
 * Remove duplicate items across sources
 * Uses hash comparison and text similarity
 */
export function deduplicateItems(
    items: NormalizedItem[],
    similarityThreshold = 0.85
): DeduplicationResult {
    const unique: NormalizedItem[] = [];
    const duplicates: NormalizedItem[] = [];
    const seenHashes = new Set<string>();

    // Sort by date descending (prefer newer items)
    const sorted = [...items].sort(
        (a, b) => b.publishedAt.getTime() - a.publishedAt.getTime()
    );

    for (const item of sorted) {
        // Quick hash check
        if (seenHashes.has(item.hash)) {
            duplicates.push(item);
            continue;
        }

        // Check similarity against existing unique items
        let isDuplicate = false;
        for (const existing of unique) {
            const titleSim = textSimilarity(item.title, existing.title);
            const contentSim = textSimilarity(item.content, existing.content);

            // High title similarity or moderate content similarity = duplicate
            if (titleSim > similarityThreshold || contentSim > similarityThreshold) {
                isDuplicate = true;
                duplicates.push(item);
                break;
            }
        }

        if (!isDuplicate) {
            unique.push(item);
            seenHashes.add(item.hash);
        }
    }

    return {
        unique,
        duplicates,
        mergedCount: duplicates.length,
    };
}

/**
 * Group items by domain
 */
export function groupByDomain(
    items: NormalizedItem[]
): Map<string, NormalizedItem[]> {
    const groups = new Map<string, NormalizedItem[]>();

    for (const item of items) {
        const domain = item.domain;
        if (!groups.has(domain)) {
            groups.set(domain, []);
        }
        groups.get(domain)!.push(item);
    }

    return groups;
}
