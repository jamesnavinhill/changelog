import { BaseAdapter } from './base.js';
import { SOURCES } from '../config/index.js';
import type { RawSourceItem } from '../types/index.js';
import RssParser from 'rss-parser';

/**
 * Reuters/AP adapter
 * Fetches news via RSS feeds from major wire services
 */
export class ReutersAdapter extends BaseAdapter {
    private readonly parser: RssParser;

    // RSS feed URLs (using Google News RSS as a more reliable alternative)
    private readonly feeds = [
        'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx1YlY4U0FtVnVHZ0pWVXlnQVAB?hl=en-US&gl=US&ceid=US:en', // World
        'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx6TVdZU0FtVnVHZ0pWVXlnQVAB?hl=en-US&gl=US&ceid=US:en', // Business
        'https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGRqTVhZU0FtVnVHZ0pWVXlnQVAB?hl=en-US&gl=US&ceid=US:en', // Technology
    ];

    constructor() {
        super(SOURCES.reuters!);
        this.parser = new RssParser();
    }

    async fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]> {
        this.log('info', 'Fetching news feeds...');

        const items: RawSourceItem[] = [];
        const sinceDate = since ?? new Date(Date.now() - 24 * 60 * 60 * 1000); // Default: last 24 hours
        const beforeDate = before;

        for (const feedUrl of this.feeds) {
            try {
                const feed = await this.parser.parseURL(feedUrl);

                for (const item of feed.items ?? []) {
                    if (!item.title || !item.link) continue;

                    const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();

                    // Skip if outside date range
                    if (pubDate < sinceDate) continue;
                    if (beforeDate && pubDate > beforeDate) continue;

                    items.push({
                        title: item.title,
                        content: item.contentSnippet ?? item.content ?? item.title,
                        url: item.link,
                        publishedAt: pubDate.toISOString(),
                        metadata: {
                            source: 'reuters',
                            feedTitle: feed.title,
                            creator: item.creator,
                        },
                    });
                }
            } catch (error) {
                this.log('warn', `Failed to fetch feed ${feedUrl}: ${error}`);
            }
        }

        // Deduplicate by URL
        const seen = new Set<string>();
        const uniqueItems = items.filter((item) => {
            if (seen.has(item.url)) return false;
            seen.add(item.url);
            return true;
        });

        // Sort by date descending
        uniqueItems.sort((a, b) =>
            new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );

        this.log('info', `Found ${uniqueItems.length} news items`);
        return uniqueItems;
    }
}
