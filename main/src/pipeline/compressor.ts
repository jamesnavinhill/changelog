import type { ChangelogEntry, Tier, Changelog } from '../types/index.js';
import { TIER_TOKEN_LIMITS } from '../types/index.js';
import { estimateTokens } from './gemini.js';

/**
 * Compress changelog entries to fit within token budget
 */
export function compressToTier(
    entries: ChangelogEntry[],
    tier: Tier
): ChangelogEntry[] {
    const limit = TIER_TOKEN_LIMITS[tier];

    if (limit === Infinity) {
        return entries;
    }

    // Sort by importance (major > notable > brief) then by date
    const sorted = [...entries].sort((a, b) => {
        const importanceOrder = { major: 0, notable: 1, brief: 2 };
        const aOrder = importanceOrder[a.importance];
        const bOrder = importanceOrder[b.importance];

        if (aOrder !== bOrder) return aOrder - bOrder;

        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });

    // Add entries until we hit the token limit
    const result: ChangelogEntry[] = [];
    let currentTokens = 0;

    for (const entry of sorted) {
        const entryTokens = estimateEntryTokens(entry);

        if (currentTokens + entryTokens > limit) {
            break;
        }

        result.push(entry);
        currentTokens += entryTokens;
    }

    return result;
}

/**
 * Estimate tokens for a single entry
 */
function estimateEntryTokens(entry: ChangelogEntry): number {
    const text = [
        entry.title,
        entry.summary,
        entry.category,
        entry.sourceName,
        entry.sourceUrl,
    ].join(' ');

    return estimateTokens(text);
}

/**
 * Create a complete changelog document
 */
export function createChangelog(
    entries: ChangelogEntry[],
    tier: Tier,
    cutoffStart?: Date
): Changelog {
    const compressed = compressToTier(entries, tier);

    // Calculate date range
    const dates = compressed.map((e) => new Date(e.publishedAt));
    const minDate = dates.length > 0
        ? new Date(Math.min(...dates.map((d) => d.getTime())))
        : new Date();
    const maxDate = dates.length > 0
        ? new Date(Math.max(...dates.map((d) => d.getTime())))
        : new Date();

    // Calculate total tokens
    const totalTokens = compressed.reduce(
        (sum, entry) => sum + estimateEntryTokens(entry),
        0
    );

    return {
        version: '1.0.0',
        generatedAt: new Date().toISOString(),
        cutoffStart: (cutoffStart ?? minDate).toISOString(),
        cutoffEnd: maxDate.toISOString(),
        tokenCount: totalTokens,
        entries: compressed,
    };
}
