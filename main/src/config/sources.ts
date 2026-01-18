import type { Domain } from '../types/index.js';

/**
 * Source definitions with URLs and configuration
 */
export interface SourceDefinition {
    name: string;
    displayName: string;
    domain: Domain;
    enabled: boolean;
    baseUrl: string;
    rateLimit: number; // requests per minute
    retryAttempts: number;
}

export const SOURCES: Record<string, SourceDefinition> = {
    wikipedia: {
        name: 'wikipedia',
        displayName: 'Wikipedia Current Events',
        domain: 'politics',
        enabled: true,
        baseUrl: 'https://en.wikipedia.org/wiki/Portal:Current_events',
        rateLimit: 10,
        retryAttempts: 3,
    },
    hackernews: {
        name: 'hackernews',
        displayName: 'Hacker News',
        domain: 'tech',
        enabled: true,
        baseUrl: 'https://hacker-news.firebaseio.com/v0',
        rateLimit: 30,
        retryAttempts: 3,
    },
    arxiv: {
        name: 'arxiv',
        displayName: 'arXiv',
        domain: 'science',
        enabled: true,
        baseUrl: 'http://export.arxiv.org/api/query',
        rateLimit: 5,
        retryAttempts: 3,
    },
    reuters: {
        name: 'reuters',
        displayName: 'Reuters',
        domain: 'business',
        enabled: true,
        baseUrl: 'https://www.reuters.com',
        rateLimit: 5,
        retryAttempts: 3,
    },
    github: {
        name: 'github',
        displayName: 'GitHub Trending',
        domain: 'tech',
        enabled: true,
        baseUrl: 'https://api.github.com',
        rateLimit: 30,
        retryAttempts: 3,
    },
    // Phase 3 adapters
    techcrunch: {
        name: 'techcrunch',
        displayName: 'TechCrunch',
        domain: 'tech',
        enabled: true,
        baseUrl: 'https://techcrunch.com',
        rateLimit: 10,
        retryAttempts: 3,
    },
    producthunt: {
        name: 'producthunt',
        displayName: 'Product Hunt',
        domain: 'tech',
        enabled: true,
        baseUrl: 'https://www.producthunt.com',
        rateLimit: 5,
        retryAttempts: 3,
    },
    who: {
        name: 'who',
        displayName: 'WHO Disease Outbreak',
        domain: 'health',
        enabled: true,
        baseUrl: 'https://www.who.int',
        rateLimit: 5,
        retryAttempts: 3,
    },
    pubmed: {
        name: 'pubmed',
        displayName: 'PubMed Trending',
        domain: 'health',
        enabled: true,
        baseUrl: 'https://eutils.ncbi.nlm.nih.gov',
        rateLimit: 3, // NCBI rate limit is strict
        retryAttempts: 3,
    },
    tldr: {
        name: 'tldr',
        displayName: 'TLDR Newsletter',
        domain: 'tech',
        enabled: true,
        baseUrl: 'https://tldr.tech',
        rateLimit: 10,
        retryAttempts: 3,
    },
} as const;

export const getEnabledSources = (): SourceDefinition[] =>
    Object.values(SOURCES).filter((s) => s.enabled);
