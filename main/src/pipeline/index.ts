export { getGeminiClient, getModel, generateContent, estimateTokens } from './gemini.js';
export { parseItems, textSimilarity, type NormalizedItem } from './parser.js';
export { deduplicateItems, groupByDomain, type DeduplicationResult } from './deduplicator.js';
export { classifyItems } from './classifier.js';
export { summarizeItems } from './summarizer.js';
export { compressToTier, createChangelog } from './compressor.js';

import type { RawSourceItem, Changelog, Tier } from '../types/index.js';
import { parseItems } from './parser.js';
import { deduplicateItems } from './deduplicator.js';
import { classifyItems } from './classifier.js';
import { summarizeItems } from './summarizer.js';
import { createChangelog } from './compressor.js';

export interface PipelineOptions {
    tier?: Tier;
    dedupeThreshold?: number;
    cutoffStart?: Date;
}

/**
 * Run the complete synthesis pipeline
 */
export async function runPipeline(
    sourceItems: Map<string, RawSourceItem[]>,
    options: PipelineOptions = {}
): Promise<Changelog> {
    const { tier = 'tier2', dedupeThreshold = 0.85, cutoffStart } = options;

    console.log('[pipeline] Starting synthesis...');

    // 1. Parse and normalize all items
    console.log('[pipeline] Parsing items...');
    const allItems = [];
    for (const [sourceName, items] of sourceItems) {
        const parsed = parseItems(items, sourceName);
        allItems.push(...parsed);
        console.log(`  - ${sourceName}: ${parsed.length} items`);
    }

    // 2. Deduplicate across sources
    console.log('[pipeline] Deduplicating...');
    const deduped = deduplicateItems(allItems, dedupeThreshold);
    console.log(`  - Removed ${deduped.mergedCount} duplicates, ${deduped.unique.length} unique`);

    // 3. Classify items by domain
    console.log('[pipeline] Classifying...');
    const classified = await classifyItems(deduped.unique);

    // 4. Summarize and create entries
    console.log('[pipeline] Summarizing...');
    const entries = await summarizeItems(classified);
    console.log(`  - Created ${entries.length} changelog entries`);

    // 5. Compress to tier and create final changelog
    console.log(`[pipeline] Compressing to ${tier}...`);
    const changelog = createChangelog(entries, tier, cutoffStart);
    console.log(`  - Final: ${changelog.entries.length} entries, ~${changelog.tokenCount} tokens`);

    return changelog;
}
