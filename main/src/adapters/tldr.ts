import { BaseAdapter } from './base.js';
import { SOURCES } from '../config/index.js';
import type { RawSourceItem } from '../types/index.js';
import * as cheerio from 'cheerio';

/**
 * TLDR Newsletter adapter
 * Fetches tech news from TLDR - already LLM-optimized summaries
 */
export class TLDRAdapter extends BaseAdapter {
    private readonly archiveUrl = 'https://tldr.tech/tech';

    constructor() {
        super(SOURCES.tldr!);
    }

    async fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]> {
        this.log('info', 'Fetching TLDR tech newsletter...');

        const items: RawSourceItem[] = [];
        const sinceDate = since ?? new Date(Date.now() - 24 * 60 * 60 * 1000);
        const beforeDate = before;

        try {
            const response = await this.fetchWithRetry(this.archiveUrl);
            const html = await response.text();
            const $ = cheerio.load(html);

            // TLDR has a structured format - parse the latest newsletter
            $('article, .newsletter-content, [data-newsletter]').each((_, element) => {
                const $el = $(element);

                // Look for story blocks
                $el.find('.story, [data-story], h3, .headline').each((_, storyEl) => {
                    const $story = $(storyEl);
                    const title = $story.find('a').first().text().trim() || $story.text().trim();
                    const link = $story.find('a').first().attr('href');
                    const summary = $story.next('p').text().trim();

                    if (!title || title.length < 10) return;

                    const url = link?.startsWith('http')
                        ? link
                        : link
                            ? `https://tldr.tech${link}`
                            : `https://tldr.tech/tech`;

                    items.push({
                        title: title.slice(0, 200),
                        content: summary || title,
                        url,
                        publishedAt: new Date().toISOString(),
                        metadata: {
                            source: 'tldr',
                            category: 'tech',
                        },
                    });
                });
            });

            // Fallback: parse RSS if available
            if (items.length === 0) {
                this.log('info', 'Trying RSS fallback...');
                const rssResponse = await this.fetchWithRetry('https://tldr.tech/tech/rss');
                const rssText = await rssResponse.text();
                const $rss = cheerio.load(rssText, { xml: true });

                $rss('item').each((_, element) => {
                    const $item = $rss(element);
                    const title = $item.find('title').text().trim();
                    const link = $item.find('link').text().trim();
                    const description = $item.find('description').text().trim();
                    const pubDate = $item.find('pubDate').text().trim();

                    if (!title) return;

                    items.push({
                        title,
                        content: description || title,
                        url: link || 'https://tldr.tech/tech',
                        publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
                        metadata: {
                            source: 'tldr',
                            category: 'tech',
                        },
                    });
                });
            }
        } catch (error) {
            this.log('error', `Failed to fetch TLDR: ${error}`);
        }

        // Deduplicate by title similarity
        const seen = new Set<string>();
        const uniqueItems = items.filter((item) => {
            const key = item.title.toLowerCase().slice(0, 50);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });

        // Filter by date
        const filteredItems = uniqueItems.filter(item => {
            const pubDate = new Date(item.publishedAt);
            if (pubDate < sinceDate) return false;
            if (beforeDate && pubDate > beforeDate) return false;
            return true;
        });

        this.log('info', `Found ${filteredItems.length} TLDR items`);
        return filteredItems.slice(0, 15); // Limit results
    }
}
