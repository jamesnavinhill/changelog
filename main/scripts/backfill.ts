#!/usr/bin/env node

/**
 * Historical Backfill Script
 * 
 * Usage:
 *   pnpm backfill --start 2026-01-01 --end 2026-01-07
 *   pnpm backfill --days 7  # Last 7 days
 * 
 * Fetches historical data and generates changelog entries for past dates.
 */

import { parseArgs } from 'node:util';
import { subDays, eachDayOfInterval, format, isValid, parse } from 'date-fns';
import { createAdapters } from '../src/adapters/index.js';
import { runPipeline } from '../src/pipeline/index.js';
import { saveJson, saveMarkdown } from '../src/storage/index.js';
import type { RawSourceItem, Tier } from '../src/types/index.js';

// Rate limit: 1 request per second
const RATE_LIMIT_MS = 1000;

interface BackfillOptions {
    startDate: Date;
    endDate: Date;
    tier: Tier;
    dryRun: boolean;
}

function parseCliArgs(): BackfillOptions {
    const { values } = parseArgs({
        options: {
            start: { type: 'string', short: 's' },
            end: { type: 'string', short: 'e' },
            days: { type: 'string', short: 'd' },
            tier: { type: 'string', short: 't', default: 'tier2' },
            'dry-run': { type: 'boolean', default: false },
            help: { type: 'boolean', short: 'h' },
        },
        allowPositionals: false,
    });

    if (values.help) {
        console.log(`
Historical Backfill Script

Usage:
  pnpm backfill --start 2026-01-01 --end 2026-01-07
  pnpm backfill --days 7

Options:
  -s, --start     Start date (YYYY-MM-DD)
  -e, --end       End date (YYYY-MM-DD), defaults to today
  -d, --days      Number of days to backfill (alternative to start/end)
  -t, --tier      Output tier: tier1, tier2, full (default: tier2)
  --dry-run       Show what would be done without executing
  -h, --help      Show this help message
        `);
        process.exit(0);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let startDate: Date;
    let endDate: Date;

    if (values.days) {
        const days = parseInt(values.days, 10);
        if (isNaN(days) || days < 1) {
            console.error('Error: --days must be a positive integer');
            process.exit(1);
        }
        startDate = subDays(today, days);
        endDate = today;
    } else if (values.start) {
        const parsed = parse(values.start, 'yyyy-MM-dd', new Date());
        if (!isValid(parsed)) {
            console.error('Error: --start must be a valid date (YYYY-MM-DD)');
            process.exit(1);
        }
        startDate = parsed;

        if (values.end) {
            const endParsed = parse(values.end, 'yyyy-MM-dd', new Date());
            if (!isValid(endParsed)) {
                console.error('Error: --end must be a valid date (YYYY-MM-DD)');
                process.exit(1);
            }
            endDate = endParsed;
        } else {
            endDate = today;
        }
    } else {
        console.error('Error: Either --start or --days is required');
        console.error('Run with --help for usage information');
        process.exit(1);
    }

    if (startDate > endDate) {
        console.error('Error: Start date cannot be after end date');
        process.exit(1);
    }

    const tier = values.tier as Tier;
    if (!['tier1', 'tier2', 'full'].includes(tier)) {
        console.error('Error: --tier must be tier1, tier2, or full');
        process.exit(1);
    }

    return {
        startDate,
        endDate,
        tier,
        dryRun: values['dry-run'] ?? false,
    };
}

function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function backfillDate(
    date: Date,
    tier: Tier,
    dryRun: boolean
): Promise<{ entries: number; success: boolean }> {
    const dateStr = format(date, 'yyyy-MM-dd');
    console.log(`\n[backfill] Processing ${dateStr}...`);

    if (dryRun) {
        console.log(`  (dry run) Would fetch and process data for ${dateStr}`);
        return { entries: 0, success: true };
    }

    try {
        // Fetch from all adapters
        const adapters = createAdapters();
        const sourceItems = new Map<string, RawSourceItem[]>();

        for (const adapter of adapters) {
            try {
                console.log(`  → ${adapter.displayName}...`);
                // Set start and end of day for precise filtering
                const startOfDay = new Date(date);
                startOfDay.setHours(0, 0, 0, 0);

                const endOfDay = new Date(date);
                endOfDay.setHours(23, 59, 59, 999);

                // Most adapters fetch "latest" - historical filtering
                // now supported via start/end dates
                const items = await adapter.fetchLatest(startOfDay, endOfDay);
                sourceItems.set(adapter.name, items);
                console.log(`    ✓ ${items.length} items`);

                // Rate limit between adapter calls
                await sleep(RATE_LIMIT_MS);
            } catch (error) {
                console.error(`    ✗ Failed: ${error}`);
                sourceItems.set(adapter.name, []);
            }
        }

        // Run pipeline
        const changelog = await runPipeline(sourceItems, { tier });

        // Save outputs
        await saveJson(changelog, `${dateStr}.json`);
        await saveMarkdown(changelog, `${dateStr}.md`);

        console.log(`  ✓ Saved ${changelog.entries.length} entries`);
        return { entries: changelog.entries.length, success: true };

    } catch (error) {
        console.error(`  ✗ Error processing ${dateStr}:`, error);
        return { entries: 0, success: false };
    }
}

async function main(): Promise<void> {
    const options = parseCliArgs();

    const dates = eachDayOfInterval({
        start: options.startDate,
        end: options.endDate,
    });

    console.log('═══════════════════════════════════════════════════════════');
    console.log('  Changelog Backfill');
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`  Start:    ${format(options.startDate, 'yyyy-MM-dd')}`);
    console.log(`  End:      ${format(options.endDate, 'yyyy-MM-dd')}`);
    console.log(`  Days:     ${dates.length}`);
    console.log(`  Tier:     ${options.tier}`);
    console.log(`  Dry Run:  ${options.dryRun ? 'Yes' : 'No'}`);
    console.log('═══════════════════════════════════════════════════════════');

    let totalEntries = 0;
    let successCount = 0;
    let failCount = 0;

    for (const date of dates) {
        const result = await backfillDate(date, options.tier, options.dryRun);
        totalEntries += result.entries;
        if (result.success) {
            successCount++;
        } else {
            failCount++;
        }

        // Rate limit between days
        if (!options.dryRun) {
            await sleep(RATE_LIMIT_MS);
        }
    }

    console.log('\n═══════════════════════════════════════════════════════════');
    console.log(`  ✓ Complete: ${successCount} days, ${failCount} failures`);
    console.log(`  → Total entries: ${totalEntries}`);
    console.log('═══════════════════════════════════════════════════════════');

    if (failCount > 0) {
        process.exit(1);
    }
}

main();
