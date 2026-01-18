import { BaseAdapter } from './base.js';
import { SOURCES } from '../config/index.js';
import type { RawSourceItem } from '../types/index.js';

// NCBI API response types
interface NCBISearchResult {
    esearchresult?: {
        idlist?: string[];
    };
}

interface NCBIAuthor {
    name: string;
}

interface NCBIPaper {
    title?: string;
    pubdate?: string;
    source?: string;
    authors?: NCBIAuthor[];
}

interface NCBISummaryResult {
    result?: Record<string, NCBIPaper>;
}

/**
 * PubMed adapter
 * Fetches trending research papers from NCBI E-utilities
 */
export class PubMedAdapter extends BaseAdapter {
    private readonly baseApiUrl = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';

    constructor() {
        super(SOURCES.pubmed!);
    }

    async fetchLatest(since?: Date, before?: Date): Promise<RawSourceItem[]> {
        this.log('info', 'Fetching PubMed trending papers...');

        const items: RawSourceItem[] = [];

        // Calculate date range for search
        const endDate = before ?? new Date();
        const startDate = since ?? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

        const formatDate = (d: Date): string => {
            const parts = d.toISOString().split('T')[0];
            return parts ? parts.replace(/-/g, '/') : '';
        };

        try {
            // Search for trending/impactful recent papers in key health categories
            const searchTerms = [
                'clinical trial[pt]',
                'breakthrough[tiab]',
                'novel treatment[tiab]',
            ];

            const query = `(${searchTerms.join(' OR ')}) AND ("${formatDate(startDate)}"[PDAT] : "${formatDate(endDate)}"[PDAT])`;

            // Step 1: Search for PMIDs
            const searchUrl = new URL(`${this.baseApiUrl}/esearch.fcgi`);
            searchUrl.searchParams.set('db', 'pubmed');
            searchUrl.searchParams.set('term', query);
            searchUrl.searchParams.set('retmax', '20');
            searchUrl.searchParams.set('sort', 'relevance');
            searchUrl.searchParams.set('retmode', 'json');

            const searchResponse = await this.fetchWithRetry(searchUrl.toString());
            const searchData = await searchResponse.json() as NCBISearchResult;

            const pmids = searchData?.esearchresult?.idlist ?? [];

            if (pmids.length === 0) {
                this.log('info', 'No papers found in search');
                return items;
            }

            // Step 2: Fetch details for PMIDs
            await this.sleep(350); // Rate limit for NCBI

            const fetchUrl = new URL(`${this.baseApiUrl}/esummary.fcgi`);
            fetchUrl.searchParams.set('db', 'pubmed');
            fetchUrl.searchParams.set('id', pmids.join(','));
            fetchUrl.searchParams.set('retmode', 'json');

            const fetchResponse = await this.fetchWithRetry(fetchUrl.toString());
            const fetchData = await fetchResponse.json() as NCBISummaryResult;

            const results = fetchData?.result ?? {};

            for (const pmid of pmids) {
                const paper = results[pmid];
                if (!paper || !paper.title) continue;

                items.push({
                    title: paper.title.replace(/<[^>]*>/g, ''), // Strip HTML
                    content: paper.title,
                    url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
                    publishedAt: paper.pubdate
                        ? new Date(paper.pubdate).toISOString()
                        : new Date().toISOString(),
                    metadata: {
                        source: 'pubmed',
                        pmid,
                        journal: paper.source,
                        authors: paper.authors?.map((a) => a.name).slice(0, 3),
                    },
                });
            }
        } catch (error) {
            this.log('error', `Failed to fetch PubMed: ${error}`);
        }

        // Filter by date
        const filteredItems = items.filter(item => {
            const pubDate = new Date(item.publishedAt);
            if (pubDate < startDate) return false;
            if (before && pubDate > before) return false;
            return true;
        });

        this.log('info', `Found ${filteredItems.length} PubMed papers`);
        return filteredItems;
    }
}
