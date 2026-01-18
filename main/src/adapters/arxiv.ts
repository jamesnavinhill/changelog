import { BaseAdapter } from './base.js';
import { SOURCES } from '../config/index.js';
import type { RawSourceItem } from '../types/index.js';
import * as cheerio from 'cheerio';

interface ArxivEntry {
    id: string;
    title: string;
    summary: string;
    published: string;
    updated: string;
    authors: string[];
    categories: string[];
    links: { href: string; type?: string }[];
}

/**
 * arXiv adapter
 * Fetches recent papers from AI/ML categories
 */
export class ArxivAdapter extends BaseAdapter {
    // Focus on AI-related categories
    private readonly categories = ['cs.AI', 'cs.LG', 'cs.CL', 'cs.CV', 'stat.ML'];
    private readonly maxResults = 50;

    constructor() {
        super(SOURCES.arxiv!);
    }

    async fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]> {
        this.log('info', 'Fetching recent papers...');

        const items: RawSourceItem[] = [];

        // Build search query for multiple categories
        const categoryQuery = this.categories.map((c) => `cat:${c}`).join('+OR+');
        const url = `${this.baseUrl}?search_query=${categoryQuery}&start=0&max_results=${this.maxResults}&sortBy=submittedDate&sortOrder=descending`;

        const response = await this.fetchWithRetry(url);
        const xml = await response.text();

        const entries = this.parseAtomFeed(xml);
        const sinceDate = since ?? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

        for (const entry of entries) {
            const publishedDate = new Date(entry.published);

            // Skip if outside date range
            if (publishedDate < sinceDate) continue;
            if (before && publishedDate > before) continue;

            // Get PDF link if available
            const pdfLink = entry.links.find((l) => l.type === 'application/pdf');
            const absLink = entry.links.find((l) => l.href.includes('/abs/'));

            items.push({
                title: entry.title.replace(/\s+/g, ' ').trim(),
                content: entry.summary.replace(/\s+/g, ' ').trim(),
                url: absLink?.href ?? pdfLink?.href ?? entry.links[0]?.href ?? '',
                publishedAt: publishedDate.toISOString(),
                metadata: {
                    arxivId: entry.id,
                    authors: entry.authors,
                    categories: entry.categories,
                    source: 'arxiv',
                },
            });
        }

        this.log('info', `Found ${items.length} recent papers`);
        return items;
    }

    private parseAtomFeed(xml: string): ArxivEntry[] {
        const $ = cheerio.load(xml, { xml: true });
        const entries: ArxivEntry[] = [];

        $('entry').each((_, el) => {
            const $entry = $(el);

            const authors: string[] = [];
            $entry.find('author name').each((_, authorEl) => {
                authors.push($(authorEl).text().trim());
            });

            const categories: string[] = [];
            $entry.find('category').each((_, catEl) => {
                const term = $(catEl).attr('term');
                if (term) categories.push(term);
            });

            const links: { href: string; type?: string }[] = [];
            $entry.find('link').each((_, linkEl) => {
                const href = $(linkEl).attr('href');
                const type = $(linkEl).attr('type');
                if (href) {
                    if (type !== undefined) {
                        links.push({ href, type });
                    } else {
                        links.push({ href });
                    }
                }
            });

            entries.push({
                id: $entry.find('id').text().trim(),
                title: $entry.find('title').text().trim(),
                summary: $entry.find('summary').text().trim(),
                published: $entry.find('published').text().trim(),
                updated: $entry.find('updated').text().trim(),
                authors,
                categories,
                links,
            });
        });

        return entries;
    }
}
