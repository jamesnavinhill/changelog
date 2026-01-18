import * as cheerio from 'cheerio';
import { BaseAdapter } from './base.js';
import { SOURCES } from '../config/index.js';
import type { RawSourceItem } from '../types/index.js';

/**
 * Wikipedia Current Events Portal adapter
 * Fetches curated daily news summaries from Wikipedia
 */
export class WikipediaAdapter extends BaseAdapter {
    constructor() {
        super(SOURCES.wikipedia!);
    }

    async fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]> {
        this.log('info', 'Fetching current events...');

        const items: RawSourceItem[] = [];
        const today = new Date();
        const startDate = since ?? new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        // Default end date is "end of today" if not specified, but for logic we just compare timestamps
        const endDate = before;

        // Fetch current events page
        const response = await this.fetchWithRetry(this.baseUrl);
        const html = await response.text();
        const $ = cheerio.load(html);

        // Parse the current events list
        // Wikipedia structures these as dated sections with bullet points
        $('.current-events-content').each((_, section) => {
            const dateText = $(section).find('.current-events-date').text().trim();
            const eventDate = this.parseDate(dateText);

            if (!eventDate) return;

            // Date filtering
            if (eventDate < startDate) return;
            if (endDate && eventDate > endDate) return;

            $(section).find('li').each((_, li) => {
                const $li = $(li);

                // Skip parent items (items that contain other lists) to avoid duplicates
                // We only want the leaf nodes which contain the actual news details
                if ($li.find('ul').length > 0 || $li.find('dl').length > 0) {
                    return;
                }

                const text = $li.text().trim();
                const links = $li.find('a');

                // Skip empty or too short entries
                if (text.length < 20) return;

                // Get the first link as source URL
                const firstLink = links.first();
                const href = firstLink.attr('href');
                const sourceUrl = href?.startsWith('http')
                    ? href
                    : href
                        ? `https://en.wikipedia.org${href}`
                        : this.baseUrl;

                items.push({
                    title: text.slice(0, 100) + (text.length > 100 ? '...' : ''),
                    content: text,
                    url: sourceUrl,
                    publishedAt: eventDate.toISOString(),
                    metadata: {
                        category: this.detectCategory(text),
                        source: 'wikipedia',
                    },
                });
            });
        });

        this.log('info', `Found ${items.length} current events`);
        return items;
    }

    private parseDate(dateText: string): Date | null {
        try {
            // Wikipedia uses format like "January 7, 2026"
            const parsed = new Date(dateText);
            return isNaN(parsed.getTime()) ? null : parsed;
        } catch {
            return null;
        }
    }

    private detectCategory(text: string): string {
        const lowered = text.toLowerCase();

        if (lowered.includes('election') || lowered.includes('vote') || lowered.includes('government')) {
            return 'Politics';
        }
        if (lowered.includes('company') || lowered.includes('stock') || lowered.includes('billion')) {
            return 'Business';
        }
        if (lowered.includes('research') || lowered.includes('study') || lowered.includes('discover')) {
            return 'Science';
        }
        if (lowered.includes('death') || lowered.includes('disease') || lowered.includes('health')) {
            return 'Health';
        }

        return 'World';
    }
}
