import { BaseAdapter } from './base.js';
import { SOURCES } from '../config/index.js';
import type { RawSourceItem } from '../types/index.js';

interface HNItem {
    id: number;
    title: string;
    url?: string;
    text?: string;
    score: number;
    time: number;
    by: string;
    descendants?: number;
}

/**
 * Hacker News adapter
 * Fetches top stories from HN front page via the official API
 */
export class HackerNewsAdapter extends BaseAdapter {
    private readonly minScore = 100; // Only fetch high-quality stories

    constructor() {
        super(SOURCES.hackernews!);
    }

    async fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]> {
        this.log('info', 'Fetching top stories...');

        // Get top story IDs
        const topStoriesUrl = `${this.baseUrl}/topstories.json`;
        const response = await this.fetchWithRetry(topStoriesUrl);
        const storyIds: number[] = await response.json() as number[];

        // Fetch top 50 stories (HN returns 500)
        const topIds = storyIds.slice(0, 50);

        const items: RawSourceItem[] = [];
        const sinceTimestamp = since ? since.getTime() / 1000 : 0;
        const beforeTimestamp = before ? before.getTime() / 1000 : Number.MAX_SAFE_INTEGER;

        // Fetch stories in parallel, with some concurrency limit
        const batchSize = 10;
        for (let i = 0; i < topIds.length; i += batchSize) {
            const batch = topIds.slice(i, i + batchSize);
            const stories = await Promise.all(
                batch.map((id) => this.fetchStory(id))
            );

            for (const story of stories) {
                if (!story) continue;

                // Skip if outside date range
                if (story.time < sinceTimestamp) continue;
                if (story.time > beforeTimestamp) continue;

                // Skip low-score stories
                if (story.score < this.minScore) continue;

                items.push({
                    title: story.title,
                    content: story.text ?? story.title,
                    url: story.url ?? `https://news.ycombinator.com/item?id=${story.id}`,
                    publishedAt: new Date(story.time * 1000).toISOString(),
                    metadata: {
                        score: story.score,
                        comments: story.descendants ?? 0,
                        author: story.by,
                        source: 'hackernews',
                    },
                });
            }
        }

        // Sort by score descending
        items.sort((a, b) => {
            const scoreA = (a.metadata?.score as number) ?? 0;
            const scoreB = (b.metadata?.score as number) ?? 0;
            return scoreB - scoreA;
        });

        this.log('info', `Found ${items.length} top stories (score >= ${this.minScore})`);
        return items;
    }

    private async fetchStory(id: number): Promise<HNItem | null> {
        try {
            const url = `${this.baseUrl}/item/${id}.json`;
            const response = await this.fetchWithRetry(url);
            return await response.json() as HNItem;
        } catch (error) {
            this.log('warn', `Failed to fetch story ${id}: ${error}`);
            return null;
        }
    }
}
