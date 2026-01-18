import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { nanoid } from 'nanoid';
import { subDays, parseISO, isAfter } from 'date-fns';
import type { Domain, Tier } from '../types/changelog';
import type { UsageEvent, ApiStats, AnalyticsStorage } from '../types/analytics';

const DATA_DIR = join(process.cwd(), 'data');
const ANALYTICS_FILE = join(DATA_DIR, 'analytics.json');
const RETENTION_DAYS = 30;

/**
 * Load analytics storage
 */
async function loadAnalytics(): Promise<AnalyticsStorage> {
    try {
        const content = await readFile(ANALYTICS_FILE, 'utf-8');
        return JSON.parse(content) as AnalyticsStorage;
    } catch {
        return {
            events: [],
            lastPruned: new Date().toISOString(),
        };
    }
}

/**
 * Save analytics storage
 */
async function saveAnalytics(storage: AnalyticsStorage): Promise<void> {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(ANALYTICS_FILE, JSON.stringify(storage, null, 2));
}

/**
 * Prune old events (older than RETENTION_DAYS)
 */
async function pruneOldEvents(storage: AnalyticsStorage): Promise<AnalyticsStorage> {
    const cutoffDate = subDays(new Date(), RETENTION_DAYS);

    storage.events = storage.events.filter(event =>
        isAfter(parseISO(event.timestamp), cutoffDate)
    );
    storage.lastPruned = new Date().toISOString();

    return storage;
}

/**
 * Track a usage event
 */
export async function trackRequest(params: {
    userId: string | null;
    endpoint: string;
    domain: Domain | null;
    tier: Tier | null;
    minQuality: number | null;
    responseTimeMs: number;
    statusCode: number;
}): Promise<void> {
    const event: UsageEvent = {
        id: `evt_${nanoid(16)}`,
        userId: params.userId,
        endpoint: params.endpoint,
        domain: params.domain,
        tier: params.tier,
        minQuality: params.minQuality,
        timestamp: new Date().toISOString(),
        responseTimeMs: params.responseTimeMs,
        statusCode: params.statusCode,
    };

    const storage = await loadAnalytics();
    storage.events.push(event);

    // Prune occasionally (every 100 events or so)
    if (storage.events.length % 100 === 0) {
        await pruneOldEvents(storage);
    }

    await saveAnalytics(storage);
}

/**
 * Get aggregate stats for a period
 */
export async function getStats(period: 'day' | 'week' | 'month'): Promise<ApiStats> {
    const storage = await loadAnalytics();

    const periodDays = period === 'day' ? 1 : period === 'week' ? 7 : 30;
    const cutoffDate = subDays(new Date(), periodDays);
    const endDate = new Date();

    const filteredEvents = storage.events.filter(event =>
        isAfter(parseISO(event.timestamp), cutoffDate)
    );

    // Calculate aggregates
    const requestsByDomain: Record<string, number> = {};
    const requestsByTier: Record<string, number> = {};
    const requestsByEndpoint: Record<string, number> = {};
    const uniqueUsers = new Set<string>();
    let totalResponseTime = 0;
    let anonymousRequests = 0;
    let errorCount = 0;

    for (const event of filteredEvents) {
        // Domain counts
        const domain = event.domain ?? 'all';
        requestsByDomain[domain] = (requestsByDomain[domain] ?? 0) + 1;

        // Tier counts
        const tier = event.tier ?? 'default';
        requestsByTier[tier] = (requestsByTier[tier] ?? 0) + 1;

        // Endpoint counts
        requestsByEndpoint[event.endpoint] = (requestsByEndpoint[event.endpoint] ?? 0) + 1;

        // User tracking
        if (event.userId) {
            uniqueUsers.add(event.userId);
        } else {
            anonymousRequests++;
        }

        // Response time
        totalResponseTime += event.responseTimeMs;

        // Error tracking
        if (event.statusCode >= 400) {
            errorCount++;
        }
    }

    return {
        period,
        startDate: cutoffDate.toISOString(),
        endDate: endDate.toISOString(),
        totalRequests: filteredEvents.length,
        requestsByDomain,
        requestsByTier,
        requestsByEndpoint,
        averageResponseTimeMs: filteredEvents.length > 0
            ? Math.round(totalResponseTime / filteredEvents.length)
            : 0,
        uniqueUsers: uniqueUsers.size,
        anonymousRequests,
        errorCount,
    };
}
