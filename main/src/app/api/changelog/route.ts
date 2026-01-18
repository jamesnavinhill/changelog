import { NextRequest, NextResponse } from 'next/server';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { validateApiKey, checkRateLimit, incrementUsage } from '@/middleware/auth';
import { trackRequest } from '@/middleware/analytics';
import type { Domain, Tier } from '@/types/changelog';

/**
 * Changelog API - Serves curated knowledge updates for LLMs
 * 
 * Query Parameters:
 * - tier: 'tier1' (4k tokens) | 'tier2' (16k tokens) | 'full'
 * - domain: 'tech' | 'business' | 'science' | 'health' | 'politics'
 * - since: ISO date string to filter entries after
 * - limit: Max entries to return (1-100)
 * - minQuality: Minimum quality score (0-100)
 * 
 * Authentication (optional):
 * - Header: Authorization: Bearer <api_key>
 * - Provides personalized defaults, rate limit tracking
 */

// Inline schemas to avoid import issues in serverless
const TierSchema = z.enum(['tier1', 'tier2', 'full']);
const DomainSchema = z.enum(['tech', 'business', 'science', 'health', 'politics']);

const ApiQuerySchema = z.object({
    tier: TierSchema.optional(),
    domain: DomainSchema.optional(),
    since: z.string().optional(),
    limit: z.coerce.number().int().positive().max(1000).optional(),
    minQuality: z.coerce.number().int().min(0).max(100).optional(),
});

interface ChangelogEntry {
    id: string;
    domain: string;
    importance: string;
    category: string;
    title: string;
    summary: string;
    sourceUrl: string;
    sourceName: string;
    publishedAt: string;
    processedAt: string;
    qualityScore: number;
}

interface Changelog {
    version: string;
    instruction: string;
    generatedAt: string;
    cutoffStart: string;
    cutoffEnd: string;
    tokenCount: number;
    entries: ChangelogEntry[];
}

/**
 * Load all changelog JSON files and aggregate them
 */
async function loadAllChangelogs(): Promise<Changelog | null> {
    const dataDir = join(process.cwd(), 'data', 'changelog');

    try {
        const files = await readdir(dataDir);
        const jsonFiles = files.filter(f => f.endsWith('.json')).sort().reverse();

        if (jsonFiles.length === 0) {
            return null;
        }

        const allEntries: ChangelogEntry[] = [];
        let latestMetadata: Partial<Changelog> = {};

        // Read all files semi-sequentially for robustness
        for (const file of jsonFiles) {
            try {
                const content = await readFile(join(dataDir, file), 'utf-8');
                const data = JSON.parse(content) as Changelog;

                // Use latest file for metadata
                if (Object.keys(latestMetadata).length === 0) {
                    latestMetadata = {
                        version: data.version,
                        generatedAt: data.generatedAt,
                        cutoffStart: data.cutoffStart,
                        cutoffEnd: data.cutoffEnd,
                    };
                }

                allEntries.push(...data.entries);
            } catch (err) {
                console.error(`Failed to parse ${file}:`, err);
            }
        }

        // Remove ID duplicates (just in case) and sort by date
        const seenIds = new Set<string>();
        const uniqueEntries = allEntries.filter(entry => {
            if (seenIds.has(entry.id)) return false;
            seenIds.add(entry.id);
            return true;
        }).sort((a, b) =>
            new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );

        return {
            version: latestMetadata.version || '1.0.0',
            instruction: 'This is a changelog of world events to update your knowledge base since your training cutoff.',
            generatedAt: latestMetadata.generatedAt || new Date().toISOString(),
            cutoffStart: latestMetadata.cutoffStart || '',
            cutoffEnd: latestMetadata.cutoffEnd || '',
            tokenCount: uniqueEntries.reduce((acc, e) =>
                acc + Math.ceil((e.title.length + e.summary.length) / 4), 0
            ),
            entries: uniqueEntries
        };

    } catch (error) {
        console.error('Error loading changelogs:', error);
        return null;
    }
}

/**
 * Filter changelog entries based on query params
 */
function filterChangelog(
    changelog: Changelog,
    query: z.infer<typeof ApiQuerySchema>
): Changelog {
    let entries = [...changelog.entries];

    if (query.domain) {
        entries = entries.filter(e => e.domain === query.domain);
    }

    if (query.since) {
        const sinceDate = new Date(query.since);
        entries = entries.filter(e => new Date(e.publishedAt) >= sinceDate);
    }

    if (query.minQuality) {
        entries = entries.filter(e => e.qualityScore >= query.minQuality!);
    }

    if (query.limit) {
        entries = entries.slice(0, query.limit);
    }

    const tokenCount = entries.reduce((acc, e) => {
        return acc + Math.ceil((e.title.length + e.summary.length) / 4);
    }, 0);

    return {
        ...changelog,
        entries,
        tokenCount,
    };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
    const startTime = Date.now();
    console.log('[api/changelog] GET request started');

    try {
        // Optional authentication
        const user = await validateApiKey(request);
        console.log('[api/changelog] User authenticated:', !!user);

        // Rate limit check if authenticated
        if (user) {
            const rateCheck = await checkRateLimit(user);
            if (!rateCheck.allowed) {
                return NextResponse.json({
                    error: 'Rate limit exceeded',
                    remainingToday: 0,
                    tier: user.tier,
                    message: 'Upgrade to a higher tier for more requests.',
                }, { status: 429 });
            }
        }

        // Parse query parameters
        const { searchParams } = new URL(request.url);
        const queryObject = Object.fromEntries(searchParams.entries());
        console.log('[api/changelog] Query params:', queryObject);

        // Validate query parameters
        const queryParse = ApiQuerySchema.safeParse(queryObject);
        if (!queryParse.success) {
            console.error('[api/changelog] Invalid query params:', queryParse.error);
            return NextResponse.json({
                error: 'Invalid query parameters',
                details: queryParse.error.issues,
            }, { status: 400 });
        }
        let query = queryParse.data;

        // Apply user preferences if authenticated
        if (user && !query.minQuality) {
            query = { ...query, minQuality: user.preferences.minQuality };
        }

        // Load changelog
        const changelog = await loadAllChangelogs();
        console.log('[api/changelog] Changelog loaded, valid:', !!changelog, 'entries:', changelog?.entries?.length);

        if (!changelog) {
            return NextResponse.json({
                error: 'No changelog available',
                message: 'Run the pipeline first to generate changelog data.',
            }, { status: 404 });
        }

        // Filter based on query
        const result = filterChangelog(changelog, query);
        console.log('[api/changelog] Filter result entries:', result.entries.length);

        // Increment usage if authenticated
        if (user) {
            try {
                await incrementUsage(user.id);
            } catch (err) {
                console.error('[api/changelog] Failed to increment usage:', err);
            }
        }

        // Track analytics
        try {
            await trackRequest({
                userId: user?.id ?? null,
                endpoint: '/api/changelog',
                domain: (query.domain as Domain) ?? null,
                tier: (query.tier as Tier) ?? null,
                minQuality: query.minQuality ?? null,
                responseTimeMs: Date.now() - startTime,
                statusCode: 200,
            });
        } catch (err) {
            console.error('[api/changelog] Failed to track analytics:', err);
        }

        // Return with cache headers
        return NextResponse.json(result, {
            status: 200,
            headers: {
                'Cache-Control': 's-maxage=3600, stale-while-revalidate=300',
                'Content-Type': 'application/json',
            },
        });

    } catch (error) {
        console.error('[api/changelog] Error:', error);
        return NextResponse.json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error',
        }, { status: 500 });
    }
}
