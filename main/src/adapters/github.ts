import { BaseAdapter } from './base.js';
import { SOURCES } from '../config/index.js';
import type { RawSourceItem } from '../types/index.js';

interface GitHubRepo {
    id: number;
    name: string;
    full_name: string;
    html_url: string;
    description: string | null;
    stargazers_count: number;
    forks_count: number;
    language: string | null;
    topics: string[];
    created_at: string;
    updated_at: string;
    pushed_at: string;
}

interface GitHubSearchResponse {
    items: GitHubRepo[];
    total_count: number;
}

/**
 * GitHub Trending adapter
 * Fetches trending repositories using the GitHub Search API
 */
export class GitHubAdapter extends BaseAdapter {
    private readonly minStars = 100;

    constructor() {
        super(SOURCES.github!);
    }

    async fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]> {
        this.log('info', 'Fetching trending repositories...');

        // Calculate date range (default: last 7 days)
        const sinceDate = since ?? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const dateStr = sinceDate.toISOString().split('T')[0];

        // Search for recently created repos with significant stars
        const query = encodeURIComponent(`created:>${dateStr} stars:>=${this.minStars}`);
        const url = `${this.baseUrl}/search/repositories?q=${query}&sort=stars&order=desc&per_page=50`;

        const response = await this.fetchWithRetry(url, {
            headers: {
                Accept: 'application/vnd.github.v3+json',
            },
        });

        const data: GitHubSearchResponse = await response.json() as GitHubSearchResponse;

        const items: RawSourceItem[] = data.items.map((repo) => ({
            title: `${repo.full_name}: ${repo.description ?? 'No description'}`,
            content: this.formatRepoContent(repo),
            url: repo.html_url,
            publishedAt: repo.created_at,
            metadata: {
                stars: repo.stargazers_count,
                forks: repo.forks_count,
                language: repo.language,
                topics: repo.topics,
                source: 'github',
            },
        }));

        this.log('info', `Found ${items.length} trending repositories`);
        return items;
    }

    private formatRepoContent(repo: GitHubRepo): string {
        const parts = [
            repo.description ?? 'No description',
            `⭐ ${repo.stargazers_count.toLocaleString()} stars`,
            repo.language ? `💻 ${repo.language}` : null,
            repo.topics.length > 0 ? `🏷️ ${repo.topics.slice(0, 5).join(', ')}` : null,
        ].filter(Boolean);

        return parts.join(' | ');
    }
}
