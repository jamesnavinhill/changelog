import { z } from 'zod/v4';
import { TierSchema } from './changelog';

/**
 * Environment configuration schema with validation
 */
export const EnvConfigSchema = z.object({
    GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    DATA_DIR: z.string().default('./data'),
});
export type EnvConfig = z.infer<typeof EnvConfigSchema>;

/**
 * Pipeline configuration
 */
export const PipelineConfigSchema = z.object({
    /** Default output tier */
    defaultTier: TierSchema.default('tier2'),

    /** Maximum entries per domain */
    maxEntriesPerDomain: z.number().int().positive().default(50),

    /** Deduplication similarity threshold (0-1) */
    dedupeThreshold: z.number().min(0).max(1).default(0.85),

    /** Include sources in output */
    includeSources: z.boolean().default(true),
});
export type PipelineConfig = z.infer<typeof PipelineConfigSchema>;

/**
 * API request query parameters
 */
export const ApiQuerySchema = z.object({
    tier: TierSchema.optional(),
    domain: z.string().optional(),
    since: z.iso.datetime().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
});
export type ApiQuery = z.infer<typeof ApiQuerySchema>;
