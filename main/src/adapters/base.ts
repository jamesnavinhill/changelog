import type { Domain, ISourceAdapter, RawSourceItem } from '../types/index.js';
import type { SourceDefinition } from '../config/index.js';

/**
 * Base class for all source adapters with common utilities
 */
export abstract class BaseAdapter implements ISourceAdapter {
    readonly name: string;
    readonly domain: Domain;
    readonly displayName: string;

    protected readonly baseUrl: string;
    protected readonly rateLimit: number;
    protected readonly retryAttempts: number;

    constructor(config: SourceDefinition) {
        this.name = config.name;
        this.domain = config.domain;
        this.displayName = config.displayName;
        this.baseUrl = config.baseUrl;
        this.rateLimit = config.rateLimit;
        this.retryAttempts = config.retryAttempts;
    }

    /**
     * Fetch latest items from this source
     * Must be implemented by subclasses
     */
    abstract fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]>;

    /**
     * Fetch with retry logic and exponential backoff
     */
    protected async fetchWithRetry(
        url: string,
        options: RequestInit = {}
    ): Promise<Response> {
        let lastError: Error | undefined;

        for (let attempt = 0; attempt < this.retryAttempts; attempt++) {
            try {
                const response = await fetch(url, {
                    ...options,
                    headers: {
                        'User-Agent': 'Changelog-Bot/1.0 (+https://github.com/changelog)',
                        ...options.headers,
                    },
                });

                if (response.ok) {
                    return response;
                }

                // Handle rate limiting
                if (response.status === 429) {
                    const retryAfter = response.headers.get('Retry-After');
                    const waitMs = retryAfter
                        ? parseInt(retryAfter, 10) * 1000
                        : this.getBackoffMs(attempt);
                    await this.sleep(waitMs);
                    continue;
                }

                // Don't retry client errors (except rate limiting)
                if (response.status >= 400 && response.status < 500) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }

                // Retry server errors
                lastError = new Error(`HTTP ${response.status}: ${response.statusText}`);
            } catch (error) {
                lastError = error instanceof Error ? error : new Error(String(error));
            }

            // Wait before retry with exponential backoff
            await this.sleep(this.getBackoffMs(attempt));
        }

        throw lastError ?? new Error('Max retries exceeded');
    }

    /**
     * Calculate exponential backoff delay
     */
    private getBackoffMs(attempt: number): number {
        const baseMs = 1000;
        const maxMs = 30000;
        const delay = Math.min(baseMs * Math.pow(2, attempt), maxMs);
        // Add jitter to prevent thundering herd
        return delay + Math.random() * 1000;
    }

    /**
     * Sleep for specified milliseconds
     */
    protected sleep(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    /**
     * Log with source prefix
     */
    protected log(level: 'debug' | 'info' | 'warn' | 'error', message: string): void {
        const prefix = `[${this.name}]`;
        console[level](`${prefix} ${message}`);
    }
}
