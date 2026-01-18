# Changelog Phase 3: Polish & Expansion

> Continuing from Phase 2 (API, automation, backfill complete). Adding remaining sources, quality scoring, and developer tools.

---

## Overview

Phase 3 adds:

1. **Additional Source Adapters** — Product Hunt, TechCrunch, WHO, PubMed, TLDR
2. **Quality Scoring** — Relevance/reliability scoring with API filtering
3. **NPM SDK** — TypeScript client for easy integration
4. **Documentation** — Usage examples and contributor guide

---

## Proposed Changes

### Additional Source Adapters

Based on the [Tier 1 curated sources](file:///d:/changelog/docs/implementation_plan.md#L34-L55) list, adding high-value sources beyond the initial 5:

---

#### [NEW] [adapters/producthunt.ts](file:///d:/changelog/main/src/adapters/producthunt.ts)

Product Hunt for new tech/startup launches:

- Uses Product Hunt GraphQL API (free tier)
- Fetches top products of the day
- Filters by upvote threshold (>100)
- Maps to tech/business domain

```typescript
export class ProductHuntAdapter extends BaseAdapter {
    readonly name = 'producthunt';
    readonly displayName = 'Product Hunt';
    readonly defaultDomain = 'tech';
}
```

---

#### [NEW] [adapters/techcrunch.ts](file:///d:/changelog/main/src/adapters/techcrunch.ts)

TechCrunch for startup/funding news:

- Uses RSS feed (<https://techcrunch.com/feed/>)
- Parses article metadata and summaries
- Focus on funding rounds and launches

---

#### [NEW] [adapters/who.ts](file:///d:/changelog/main/src/adapters/who.ts)

WHO Disease Outbreak News:

- Uses WHO DONS RSS feed
- Parses outbreak alerts and summaries
- Maps to health domain

---

#### [NEW] [adapters/pubmed.ts](file:///d:/changelog/main/src/adapters/pubmed.ts)

PubMed Trending papers:

- Uses NCBI E-utilities API (free)
- Fetches trending/highly cited recent papers
- Focus on health/science domains

---

#### [NEW] [adapters/tldr.ts](file:///d:/changelog/main/src/adapters/tldr.ts)

TLDR Newsletter (tech):

- Uses TLDR daily archive page
- Already LLM-optimized format
- Quick to parse, high signal

---

#### [MODIFY] [adapters/index.ts](file:///d:/changelog/main/src/adapters/index.ts)

Register new adapters in `createAdapters()`:

```typescript
export function createAdapters(): ISourceAdapter[] {
    return [
        new WikipediaAdapter(),
        new HackerNewsAdapter(),
        new ArxivAdapter(),
        new ReutersAdapter(),
        new GitHubAdapter(),
        // Phase 3 additions
        new ProductHuntAdapter(),
        new TechCrunchAdapter(),
        new WHOAdapter(),
        new PubMedAdapter(),
        new TLDRAdapter(),
    ];
}
```

---

### Quality Scoring System

#### [MODIFY] [types/changelog.ts](file:///d:/changelog/main/src/types/changelog.ts)

Add quality score field:

```typescript
export interface ChangelogEntry {
    // ... existing fields
    qualityScore: number;  // 0-100, higher = better
}
```

---

#### [MODIFY] [pipeline/summarizer.ts](file:///d:/changelog/main/src/pipeline/summarizer.ts)

Implement scoring based on:

- Source reliability tier (wire services > blogs)
- Content freshness (hours old)
- Detail depth (summary length, sources cited)
- Cross-source validation (same event from multiple sources)

```typescript
function calculateQualityScore(entry: ChangelogEntry): number {
    let score = 50; // base
    score += SOURCE_RELIABILITY[entry.sourceName] ?? 0;
    score += freshnessBonus(entry.publishedAt);
    score += detailBonus(entry.summary);
    return Math.min(100, Math.max(0, score));
}
```

---

#### [MODIFY] [api/changelog.ts](file:///d:/changelog/main/api/changelog.ts)

Add `minQuality` query parameter:

```typescript
const ApiQuerySchema = z.object({
    // ... existing params
    minQuality: z.coerce.number().min(0).max(100).optional(),
});

function filterChangelog(changelog, query) {
    // ... existing filters
    if (query.minQuality) {
        entries = entries.filter(e => e.qualityScore >= query.minQuality);
    }
}
```

---

### NPM SDK Package

#### [NEW] sdk/ directory structure

```
main/sdk/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts        # Main exports
│   ├── client.ts       # ChangelogClient class
│   ├── types.ts        # Re-exported types
│   └── utils.ts        # Helper functions
└── README.md
```

---

#### [NEW] [sdk/src/client.ts](file:///d:/changelog/main/sdk/src/client.ts)

TypeScript client with typed responses:

```typescript
export class ChangelogClient {
    constructor(private baseUrl: string = 'https://changelog.vercel.app') {}
    
    async getChangelog(options?: ChangelogOptions): Promise<Changelog>;
    async getByDomain(domain: Domain): Promise<ChangelogEntry[]>;
    async getRecent(limit?: number): Promise<ChangelogEntry[]>;
    async getTier(tier: Tier): Promise<Changelog>;
}
```

---

### Documentation

#### [MODIFY] [README.md](file:///d:/changelog/main/README.md)

Expand with:

- API endpoint documentation
- SDK usage examples
- Environment setup for contributors
- Troubleshooting guide

---

## Verification Plan

### Automated Tests

```bash
# TypeScript compilation
cd main && pnpm typecheck

# Lint check
pnpm lint
```

### Manual Adapter Testing

Run pipeline with new adapters and verify output:

```bash
cd main
pnpm pipeline

# Check logs for each adapter fetching successfully
# Verify data/changelog/*.json contains entries from new sources
```

### API Quality Filter Testing

```bash
# Start local server
cd main && pnpm vercel-dev

# Test quality filtering
curl "http://localhost:3000/api/changelog?minQuality=70"

# Verify only high-quality entries returned
```

### SDK Testing

```bash
# After SDK implementation
cd main/sdk
pnpm build
pnpm test

# Or test against local API
node -e "const { ChangelogClient } = require('./dist'); new ChangelogClient('http://localhost:3000').getRecent().then(console.log)"
```

---

## Dependencies

New adapters may require:

- `graphql-request` for Product Hunt API (optional, can use fetch)
- No other new dependencies expected (reuse cheerio, rss-parser, date-fns)

---

> [!NOTE]
> **Scope Flexibility**: If certain sources are difficult to integrate (e.g., Product Hunt requires OAuth), we can defer them to a future phase. The quality scoring and SDK are higher priority.
