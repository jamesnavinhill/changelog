import { NextRequest, NextResponse } from 'next/server';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod/v4';
import { validateApiKey, checkRateLimit, incrementUsage } from '@/middleware/auth';
import { trackRequest } from '@/middleware/analytics';
import type { Domain } from '@/types/changelog';

/**
 * GET /api/changelog/[domain]
 * 
 * Domain-specific changelog endpoints:
 * - /api/changelog/tech
 * - /api/changelog/business
 * - /api/changelog/science
 * - /api/changelog/health
 * - /api/changelog/politics
 */

const VALID_DOMAINS = ['tech', 'business', 'science', 'health', 'politics'] as const;

const QuerySchema = z.object({
    since: z.string().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    minQuality: z.coerce.number().int().min(0).max(100).optional(),
    tier: z.enum(['tier1', 'tier2', 'full']).optional(),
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
    generatedAt: string;
    cutoffStart: string;
    cutoffEnd: string;
    tokenCount: number;
    entries: ChangelogEntry[];
}

async function loadLatestChangelog(): Promise<Changelog | null> {
    const dataDir = join(process.cwd(), 'data', 'changelog');

    try {
        const today = new Date().toISOString().split('T')[0];
        const todayPath = join(dataDir, `${today}.json`);

        try {
            const content = await readFile(todayPath, 'utf-8');
            return JSON.parse(content) as Changelog;
        } catch {
            const files = await readdir(dataDir);
            const jsonFiles = files.filter(f => f.endsWith('.json')).sort().reverse();

            if (jsonFiles.length === 0) return null;

            const latestPath = join(dataDir, jsonFiles[0]!);
            const content = await readFile(latestPath, 'utf-8');
            return JSON.parse(content) as Changelog;
        }
    } catch {
        return null;
    }
}

interface RouteContext {
    params: Promise<{ domain: string }>;
}

export async function GET(
    request: NextRequest,
    context: RouteContext
): Promise<NextResponse> {
    const startTime = Date.now();
    const { domain } = await context.params;

    if (!VALID_DOMAINS.includes(domain as typeof VALID_DOMAINS[number])) {
        return NextResponse.json({
            error: 'Invalid domain',
            validDomains: VALID_DOMAINS,
        }, { status: 400 });
    }

    try {
        // Optional auth
        const user = await validateApiKey(request);

        // Rate limit check if authenticated
        if (user) {
            const rateCheck = await checkRateLimit(user);
            if (!rateCheck.allowed) {
                return NextResponse.json({
                    error: 'Rate limit exceeded',
                    remainingToday: 0,
                    tier: user.tier,
                }, { status: 429 });
            }
            await incrementUsage(user.id);
        }

        // Parse query parameters
        const { searchParams } = new URL(request.url);
        const queryObject = Object.fromEntries(searchParams.entries());

        // Validate query
        const queryParse = QuerySchema.safeParse(queryObject);
        if (!queryParse.success) {
            return NextResponse.json({
                error: 'Invalid query parameters',
                details: queryParse.error.issues,
            }, { status: 400 });
        }
        const query = queryParse.data;

        // Load changelog
        const changelog = await loadLatestChangelog();
        if (!changelog) {
            return NextResponse.json({
                error: 'No changelog available',
                message: 'Run the pipeline first to generate changelog data.',
            }, { status: 404 });
        }

        // Filter entries
        let entries = changelog.entries.filter(e => e.domain === domain);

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

        // Calculate token count
        const tokenCount = entries.reduce((acc, e) => {
            return acc + Math.ceil((e.title.length + e.summary.length) / 4);
        }, 0);

        const result = {
            ...changelog,
            domain,
            entries,
            tokenCount,
        };

        // Track analytics
        await trackRequest({
            userId: user?.id ?? null,
            endpoint: `/api/changelog/${domain}`,
            domain: domain as Domain,
            tier: query.tier ?? null,
            minQuality: query.minQuality ?? null,
            responseTimeMs: Date.now() - startTime,
            statusCode: 200,
        });

        return NextResponse.json(result, {
            status: 200,
            headers: {
                'Cache-Control': 's-maxage=3600, stale-while-revalidate=300',
            },
        });

    } catch (error) {
        console.error(`[api/changelog/${domain}] Error:`, error);
        return NextResponse.json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error',
        }, { status: 500 });
    }
}
