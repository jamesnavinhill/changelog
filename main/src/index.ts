#!/usr/bin/env node

/**
 * Changelog - A continuously updated knowledge layer for LLMs
 * 
 * This is the main entry point for running the changelog pipeline.
 */

import { createAdapters } from './adapters/index.js';
import { runPipeline } from './pipeline/index.js';
import { saveJson, saveMarkdown } from './storage/index.js';
import type { RawSourceItem, Tier } from './types/index.js';

async function main(): Promise<void> {
    console.log('═══════════════════════════════════════════════════════════');
    console.log('  Changelog Pipeline');
    console.log('  A continuously updated knowledge layer for LLMs');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');

    const startTime = Date.now();
    const tier = (process.env.TIER as Tier) ?? 'tier2';

    try {
        // 1. Fetch from all sources
        console.log('[main] Fetching from sources...');
        const adapters = createAdapters();
        const sourceItems = new Map<string, RawSourceItem[]>();

        for (const adapter of adapters) {
            try {
                console.log(`  → ${adapter.displayName}...`);
                const items = await adapter.fetchLatest();
                sourceItems.set(adapter.name, items);
                console.log(`    ✓ ${items.length} items`);
            } catch (error) {
                console.error(`    ✗ Failed: ${error}`);
                sourceItems.set(adapter.name, []);
            }
        }

        // 2. Run synthesis pipeline
        console.log('');
        const changelog = await runPipeline(sourceItems, { tier });

        // 3. Save outputs
        console.log('');
        console.log('[main] Saving outputs...');
        const date = new Date().toISOString().split('T')[0];
        await saveJson(changelog, `${date}.json`);
        await saveMarkdown(changelog, `${date}.md`);

        // 4. Summary
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
        console.log('');
        console.log('═══════════════════════════════════════════════════════════');
        console.log(`  ✓ Complete in ${elapsed}s`);
        console.log(`  → ${changelog.entries.length} entries`);
        console.log(`  → ~${changelog.tokenCount} tokens (${tier})`);
        console.log('═══════════════════════════════════════════════════════════');

    } catch (error) {
        console.error('[main] Pipeline failed:', error);
        process.exit(1);
    }
}

main();
