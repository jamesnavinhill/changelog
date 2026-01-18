import type { Changelog, ChangelogEntry, ChangelogOptions, Domain, Tier } from './types.js';
import { ChangelogError } from './types.js';

/**
 * Default API endpoint
 */
const DEFAULT_BASE_URL = 'https://changelog-api.vercel.app';

/**
 * ChangelogClient - TypeScript client for the Changelog API
 * 
 * @example
 * ```typescript
 * const client = new ChangelogClient();
 * 
 * // Get all changelog entries
 * const changelog = await client.getChangelog();
 * 
 * // Get tech news only
 * const techNews = await client.getByDomain('tech');
 * 
 * // Get high-quality recent entries
 * const quality = await client.getChangelog({ minQuality: 70, limit: 20 });
 * ```
 */
export class ChangelogClient {
    private readonly baseUrl: string;

    /**
     * Create a new ChangelogClient
     * @param baseUrl - API base URL (default: https://changelog-api.vercel.app)
     */
    constructor(baseUrl: string = DEFAULT_BASE_URL) {
        this.baseUrl = baseUrl.replace(/\/$/, ''); // Remove trailing slash
    }

    /**
     * Build URL with query parameters
     */
    private buildUrl(options?: ChangelogOptions): string {
        const url = new URL(`${this.baseUrl}/api/changelog`);

        if (options?.tier) url.searchParams.set('tier', options.tier);
        if (options?.domain) url.searchParams.set('domain', options.domain);
        if (options?.since) url.searchParams.set('since', options.since);
        if (options?.limit) url.searchParams.set('limit', options.limit.toString());
        if (options?.minQuality) url.searchParams.set('minQuality', options.minQuality.toString());

        return url.toString();
    }

    /**
     * Fetch and parse JSON response
     */
    private async request<T>(url: string): Promise<T> {
        const response = await fetch(url);

        if (!response.ok) {
            let details: unknown;
            try {
                details = await response.json();
            } catch {
                details = await response.text();
            }
            throw new ChangelogError(
                `API request failed: ${response.statusText}`,
                response.status,
                details
            );
        }

        return response.json() as Promise<T>;
    }

    /**
     * Get changelog with optional filters
     * 
     * @param options - Query options (tier, domain, since, limit, minQuality)
     * @returns Full changelog response
     */
    async getChangelog(options?: ChangelogOptions): Promise<Changelog> {
        const url = this.buildUrl(options);
        return this.request<Changelog>(url);
    }

    /**
     * Get changelog entries for a specific domain
     * 
     * @param domain - Domain to filter by (tech, business, science, health, politics)
     * @param limit - Optional max entries to return
     * @returns Array of changelog entries
     */
    async getByDomain(domain: Domain, limit?: number): Promise<ChangelogEntry[]> {
        const changelog = await this.getChangelog({ domain, limit });
        return changelog.entries;
    }

    /**
     * Get the most recent changelog entries
     * 
     * @param limit - Max entries to return (default: 20)
     * @returns Array of recent changelog entries
     */
    async getRecent(limit = 20): Promise<ChangelogEntry[]> {
        const changelog = await this.getChangelog({ limit });
        return changelog.entries;
    }

    /**
     * Get changelog for a specific tier
     * 
     * @param tier - Output tier: tier1 (4k tokens), tier2 (16k), or full
     * @returns Changelog within token budget
     */
    async getTier(tier: Tier): Promise<Changelog> {
        return this.getChangelog({ tier });
    }

    /**
     * Get high-quality entries only
     * 
     * @param minScore - Minimum quality score (0-100, default: 70)
     * @param limit - Optional max entries
     * @returns Array of high-quality entries
     */
    async getHighQuality(minScore = 70, limit?: number): Promise<ChangelogEntry[]> {
        const changelog = await this.getChangelog({ minQuality: minScore, limit });
        return changelog.entries;
    }

    /**
     * Get entries since a specific date
     * 
     * @param since - ISO date string or Date object
     * @param options - Additional filter options
     * @returns Changelog with entries after the date
     */
    async getSince(since: string | Date, options?: Omit<ChangelogOptions, 'since'>): Promise<Changelog> {
        const sinceStr = since instanceof Date ? since.toISOString() : since;
        return this.getChangelog({ ...options, since: sinceStr });
    }
}
