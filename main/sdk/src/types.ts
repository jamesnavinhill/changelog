/**
 * Changelog SDK Types
 * Typed interfaces for the Changelog API responses
 */

/** Domain categories for changelog entries */
export type Domain = 'tech' | 'business' | 'science' | 'health' | 'politics';

/** Importance levels for changelog entries */
export type Importance = 'major' | 'notable' | 'brief';

/** Output tier levels */
export type Tier = 'tier1' | 'tier2' | 'full';

/**
 * A single changelog entry with source attribution
 */
export interface ChangelogEntry {
    id: string;
    domain: Domain;
    importance: Importance;
    category: string;
    title: string;
    summary: string;
    sourceUrl: string;
    sourceName: string;
    publishedAt: string;
    processedAt: string;
    qualityScore: number;
}

/**
 * Complete changelog response from the API
 */
export interface Changelog {
    version: string;
    generatedAt: string;
    cutoffStart: string;
    cutoffEnd: string;
    tokenCount: number;
    entries: ChangelogEntry[];
}

/**
 * Query options for fetching changelogs
 */
export interface ChangelogOptions {
    /** Output tier: tier1 (4k tokens), tier2 (16k), or full */
    tier?: Tier;
    /** Filter by domain */
    domain?: Domain;
    /** Filter entries after this ISO date */
    since?: string;
    /** Maximum entries to return (1-100) */
    limit?: number;
    /** Minimum quality score (0-100) */
    minQuality?: number;
}

/**
 * SDK Error class for API errors
 */
export class ChangelogError extends Error {
    constructor(
        message: string,
        public readonly status?: number,
        public readonly details?: unknown
    ) {
        super(message);
        this.name = 'ChangelogError';
    }
}
