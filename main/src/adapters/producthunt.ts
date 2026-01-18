import { BaseAdapter } from './base.js';
import { SOURCES } from '../config/index.js';
import type { RawSourceItem } from '../types/index.js';
import * as cheerio from 'cheerio';

/**
 * Product Hunt adapter
 * Fetches top products from the daily page
 */
export class ProductHuntAdapter extends BaseAdapter {
    constructor() {
        super(SOURCES.producthunt!);
    }

    async fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]> {
        this.log('info', 'Fetching Product Hunt top products...');

        const items: RawSourceItem[] = [];
        const sinceDate = since ?? new Date(Date.now() - 24 * 60 * 60 * 1000);
        const beforeDate = before;
        const today = new Date().toISOString().split('T')[0];

        try {
            // Fetch the main page to get today's products
            const response = await this.fetchWithRetry('https://www.producthunt.com/');
            const html = await response.text();
            const $ = cheerio.load(html);

            // Parse product cards from the page
            $('[data-test="post-item"]').each((_, element) => {
                const $el = $(element);
                const title = $el.find('[data-test="post-name"]').text().trim();
                const tagline = $el.find('[data-test="post-tagline"]').text().trim();
                const link = $el.find('a').first().attr('href');
                const votes = parseInt($el.find('[data-test="vote-button"]').text().trim()) || 0;

                if (!title || !link) return;

                const fullUrl = link.startsWith('http')
                    ? link
                    : `https://www.producthunt.com${link}`;

                // Only include products with significant upvotes
                if (votes >= 50) {
                    items.push({
                        title,
                        content: tagline || title,
                        url: fullUrl,
                        publishedAt: new Date().toISOString(),
                        metadata: {
                            source: 'producthunt',
                            votes,
                            tagline,
                        },
                    });
                }
            });

            // Fallback: try RSS feed if scraping didn't work
            if (items.length === 0) {
                this.log('info', 'Falling back to RSS feed...');
                const rssResponse = await this.fetchWithRetry('https://www.producthunt.com/feed');
                const rssText = await rssResponse.text();
                const $rss = cheerio.load(rssText, { xml: true });

                $rss('item').each((_, element) => {
                    const $item = $rss(element);
                    const title = $item.find('title').text().trim();
                    const link = $item.find('link').text().trim();
                    const description = $item.find('description').text().trim();
                    const pubDate = $item.find('pubDate').text().trim();

                    if (!title || !link) return;

                    items.push({
                        title,
                        content: description || title,
                        url: link,
                        publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
                        metadata: {
                            source: 'producthunt',
                        },
                    });
                });
            }
        }
        catch (error) {
            this.log('error', `Failed to fetch Product Hunt: ${error}`);
        }

        // Filter by date
        const filteredItems = items.filter(item => {
            const pubDate = new Date(item.publishedAt);
            if (pubDate < sinceDate) return false;
            if (beforeDate && pubDate > beforeDate) return false;
            return true;
        });

        this.log('info', `Found ${filteredItems.length} Product Hunt items`);
        return filteredItems.slice(0, 20); // Limit to top 20
    }
}
