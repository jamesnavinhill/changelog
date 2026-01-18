import { z } from 'zod/v4';
import { DomainSchema, type Domain } from './changelog';

/**
 * Raw item fetched from a source before processing
 */
export const RawSourceItemSchema = z.object({
    title: z.string(),
    content: z.string(),
    url: z.url(),
    publishedAt: z.iso.datetime(),
    metadata: z.record(z.string(), z.unknown()).optional(),
});
export type RawSourceItem = z.infer<typeof RawSourceItemSchema>;

/**
 * Source adapter interface
 */
export interface ISourceAdapter {
    /** Unique identifier for this source */
    readonly name: string;

    /** Primary domain this source covers */
    readonly domain: Domain;

    /** Human-readable display name */
    readonly displayName: string;

    /**
     * Fetch latest items from this source
     * @param since - Only fetch items published after this date
     * @returns Array of raw source items
     */
    fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]>;
}

/**
 * Source configuration schema
 */
export const SourceConfigSchema = z.object({
    name: z.string(),
    domain: DomainSchema,
    enabled: z.boolean().default(true),
    rateLimit: z.number().int().positive().default(10), // requests per minute
    retryAttempts: z.number().int().nonnegative().default(3),
});
export type SourceConfig = z.infer<typeof SourceConfigSchema>;
