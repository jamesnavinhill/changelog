import { BaseAdapter } from './base.js';
import { SOURCES } from '../config/index.js';
import type { RawSourceItem } from '../types/index.js';
import RssParser from 'rss-parser';

/**
 * WHO Disease Outbreak News adapter
 * Fetches global health alerts from WHO
 */
export class WHOAdapter extends BaseAdapter {
    private readonly parser: RssParser;
    private readonly feedUrl = 'https://www.who.int/feeds/entity/don/en/rss.xml';

    constructor() {
        super(SOURCES.who!);
        this.parser = new RssParser();
    }

    async fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]> {
        this.log('info', 'Fetching WHO Disease Outbreak News...');

        const items: RawSourceItem[] = [];
        const sinceDate = since ?? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const beforeDate = before; // Default: last 7 days

        try {
            const feed = await this.parser.parseURL(this.feedUrl);

            for (const item of feed.items ?? []) {
                if (!item.title || !item.link) continue;

                const pubDate = item.pubDate ? new Date(item.pubDate) : new Date();
                if (pubDate < sinceDate) continue;

                items.push({
                    title: item.title,
                    content: item.contentSnippet ?? item.content ?? item.title,
                    url: item.link,
                    publishedAt: pubDate.toISOString(),
                    metadata: {
                        source: 'who',
                        feedTitle: feed.title,
                        category: 'disease-outbreak',
                    },
                });
            }
        } catch (error) {
            this.log('warn', `Primary feed failed, trying alternate: ${error}`);

            // Fallback to WHO news page scraping
            try {
                const response = await this.fetchWithRetry(
                    'https://www.who.int/emergencies/disease-outbreak-news'
                );
                const html = await response.text();
                const cheerio = await import('cheerio');
                const $ = cheerio.load(html);

                $('article, .list-view__item').each((_, element) => {
                    const $el = $(element);
                    const title = $el.find('h3, .list-view__title').text().trim();
                    const link = $el.find('a').first().attr('href');
                    const dateStr = $el.find('time, .date').text().trim();

                    if (!title || !link) return;

                    const fullUrl = link.startsWith('http')
                        ? link
                        : `https://www.who.int${link}`;

                    items.push({
                        title,
                        content: title,
                        url: fullUrl,
                        publishedAt: dateStr ? new Date(dateStr).toISOString() : new Date().toISOString(),
                        metadata: {
                            source: 'who',
                            category: 'disease-outbreak',
                        },
                    });
                });
            } catch (fallbackError) {
                this.log('error', `Both WHO sources failed: ${fallbackError}`);
            }
        }

        // Filter by date
        const filteredItems = items.filter(item => {
            const pubDate = new Date(item.publishedAt);
            if (pubDate < sinceDate) return false;
            if (beforeDate && pubDate > beforeDate) return false;
            return true;
        });

        this.log('info', `Found ${filteredItems.length} WHO alerts`);
        return filteredItems;
    }
}
