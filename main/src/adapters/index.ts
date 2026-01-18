export { BaseAdapter } from './base.js';
export { WikipediaAdapter } from './wikipedia.js';
export { HackerNewsAdapter } from './hackernews.js';
export { ArxivAdapter } from './arxiv.js';
export { ReutersAdapter } from './reuters.js';
export { GitHubAdapter } from './github.js';
// Phase 3 adapters
export { TechCrunchAdapter } from './techcrunch.js';
export { ProductHuntAdapter } from './producthunt.js';
export { WHOAdapter } from './who.js';
export { PubMedAdapter } from './pubmed.js';
export { TLDRAdapter } from './tldr.js';

import type { ISourceAdapter } from '../types/index.js';
import { WikipediaAdapter } from './wikipedia.js';
import { HackerNewsAdapter } from './hackernews.js';
import { ArxivAdapter } from './arxiv.js';
import { ReutersAdapter } from './reuters.js';
import { GitHubAdapter } from './github.js';
// Phase 3 adapters
import { TechCrunchAdapter } from './techcrunch.js';
import { ProductHuntAdapter } from './producthunt.js';
import { WHOAdapter } from './who.js';
import { PubMedAdapter } from './pubmed.js';
import { TLDRAdapter } from './tldr.js';

/**
 * Create all available source adapters
 */
export function createAdapters(): ISourceAdapter[] {
    return [
        // Phase 1 adapters
        new WikipediaAdapter(),
        new HackerNewsAdapter(),
        new ArxivAdapter(),
        new ReutersAdapter(),
        new GitHubAdapter(),
        // Phase 3 adapters
        new TechCrunchAdapter(),
        new ProductHuntAdapter(),
        new WHOAdapter(),
        new PubMedAdapter(),
        new TLDRAdapter(),
    ];
}
