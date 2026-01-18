import { BaseAdapter } from './base.js';
import { SOURCES } from '../config/index.js';
import type { RawSourceItem } from '../types/index.js';
import RssParser from 'rss-parser';

/**
 * TechCrunch adapter
 * Fetches startup/funding news via RSS feed
 */
export class TechCrunchAdapter extends BaseAdapter {
    private readonly parser: RssParser;
    private readonly feedUrl = 'https://techcrunch.com/feed/';

    constructor() {
        super(SOURCES.techcrunch!);
        this.parser = new RssParser();
    }

    async fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]> {
        this.log('info', 'Fetching TechCrunch feed...');

        const items: RawSourceItem[] = [];
        const sinceDate = since ?? new Date(Date.now() - 24 * 60 * 60 * 1000);
        const beforeDate = before;

        try {
            const feed = await this.parser.parseURL(this.feedUrl);

            for (const item of feed.items ?? []) {
                if (!item.title || !item.link) continue;

                const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();

                // Date filtering
                if (pubDate < sinceDate) continue;
                if (beforeDate && pubDate > beforeDate) continue;

                // Extract categories for better classification
                const categories = item.categories ?? [];
                const isFunding = categories.some(c =>
                    c.toLowerCase().includes('funding') ||
                    c.toLowerCase().includes('venture')
                );

                items.push({
                    title: item.title,
                    content: item.contentSnippet ?? item.content ?? item.title,
                    url: item.link,
                    publishedAt: pubDate.toISOString(),
                    metadata: {
                        source: 'techcrunch',
                        categories,
                        isFunding,
                        creator: item.creator,
                    },
                });
            }
        } catch (error) {
            this.log('error', `Failed to fetch TechCrunch feed: ${error}`);
        }

        // Sort by date descending
        items.sort((a, b) =>
            new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );

        this.log('info', `Found ${items.length} TechCrunch articles`);
        return items;
    }
}
