import { z } from 'zod/v4';

/**
 * Domain categories for changelog entries
 */
export const DomainSchema = z.enum(['tech', 'business', 'science', 'health', 'politics']);
export type Domain = z.infer<typeof DomainSchema>;

/**
 * Importance levels for changelog entries
 */
export const ImportanceSchema = z.enum(['major', 'notable', 'brief']);
export type Importance = z.infer<typeof ImportanceSchema>;

/**
 * A single changelog entry with source attribution
 */
export const ChangelogEntrySchema = z.object({
    id: z.string(),
    domain: DomainSchema,
    importance: ImportanceSchema,
    category: z.string(), // e.g., "Release", "Funding", "Discovery"
    title: z.string(),
    summary: z.string(),
    sourceUrl: z.url(),
    sourceName: z.string(),
    publishedAt: z.iso.datetime(),
    processedAt: z.iso.datetime(),
    qualityScore: z.number().int().min(0).max(100), // 0-100, higher = better
});
export type ChangelogEntry = z.infer<typeof ChangelogEntrySchema>;

/**
 * Complete changelog document
 */
export const ChangelogSchema = z.object({
    version: z.string(),
    generatedAt: z.iso.datetime(),
    cutoffStart: z.iso.datetime(), // Training cutoff reference
    cutoffEnd: z.iso.datetime(),   // Latest entry date
    tokenCount: z.number().int().nonnegative(),
    entries: z.array(ChangelogEntrySchema),
});
export type Changelog = z.infer<typeof ChangelogSchema>;

/**
 * Tiered output schemas with token budgets
 */
export const TierSchema = z.enum(['tier1', 'tier2', 'full']);
export type Tier = z.infer<typeof TierSchema>;

export const TIER_TOKEN_LIMITS: Record<Tier, number> = {
    tier1: 4000,
    tier2: 16000,
    full: Infinity,
} as const;
