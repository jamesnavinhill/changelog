import { z } from 'zod/v4';
import { DomainSchema, TierSchema } from './changelog';

/**
 * A single API usage event for analytics
 */
export const UsageEventSchema = z.object({
    id: z.string(),                          // evt_xxx format
    userId: z.string().nullable(),           // null for anonymous requests
    endpoint: z.string(),                    // /api/changelog, /api/changelog/tech, etc.
    domain: DomainSchema.nullable(),         // Domain filter used
    tier: TierSchema.nullable(),             // Tier requested
    minQuality: z.number().nullable(),       // Quality filter used
    timestamp: z.iso.datetime(),
    responseTimeMs: z.number().int().nonnegative(),
    statusCode: z.number().int(),
});
export type UsageEvent = z.infer<typeof UsageEventSchema>;

/**
 * Aggregated API statistics
 */
export const ApiStatsSchema = z.object({
    period: z.enum(['day', 'week', 'month']),
    startDate: z.string(),
    endDate: z.string(),
    totalRequests: z.number().int().nonnegative(),
    requestsByDomain: z.record(z.string(), z.number().int()),
    requestsByTier: z.record(z.string(), z.number().int()),
    requestsByEndpoint: z.record(z.string(), z.number().int()),
    averageResponseTimeMs: z.number().nonnegative(),
    uniqueUsers: z.number().int().nonnegative(),
    anonymousRequests: z.number().int().nonnegative(),
    errorCount: z.number().int().nonnegative(),
});
export type ApiStats = z.infer<typeof ApiStatsSchema>;

/**
 * Analytics storage schema (rolling 30 days)
 */
export const AnalyticsStorageSchema = z.object({
    events: z.array(UsageEventSchema),
    lastPruned: z.iso.datetime(),            // Last cleanup timestamp
});
export type AnalyticsStorage = z.infer<typeof AnalyticsStorageSchema>;

/**
 * Daily usage storage for rate limiting
 */
export const DailyUsageSchema = z.record(
    z.string(),                              // Date (YYYY-MM-DD)
    z.record(
        z.string(),                          // User ID
        z.object({ requests: z.number().int() })
    )
);
export type DailyUsage = z.infer<typeof DailyUsageSchema>;
