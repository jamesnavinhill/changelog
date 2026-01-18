# Changelog: Implementation Plan

> A continuously updated knowledge layer for LLMs — filling the training cutoff gap with curated, synthesized knowledge.

---

## Overview

Build a TypeScript-based system that:

1. **Ingests** from pre-curated sources (Wikipedia Current Events, HN, arXiv, Reuters, GitHub Trending)
2. **Synthesizes** via Gemini pipeline (dedupe, classify, summarize, compress)
3. **Stores** in tiered format (4k tokens → 16k tokens → full archive)
4. **Delivers** via Vercel API endpoint

**Stack**: TypeScript + pnpm | Gemini 2.5 Flash | GitHub Actions | Vercel

---

## Proposed Changes

### [NEW] Project Root Structure

```
main/
├── src/
│   ├── adapters/           # Source adapters
│   │   ├── base.ts         # Abstract SourceAdapter class
│   │   ├── wikipedia.ts    # Wikipedia Current Events
│   │   ├── hackernews.ts   # Hacker News front page
│   │   ├── arxiv.ts        # arXiv trending papers
│   │   ├── reuters.ts      # Reuters/AP wire
│   │   └── github.ts       # GitHub trending repos
│   ├── pipeline/           # Gemini synthesis pipeline
│   │   ├── parser.ts       # Source normalization
│   │   ├── deduplicator.ts # Cross-source deduplication
│   │   ├── classifier.ts   # Domain classification
│   │   ├── summarizer.ts   # Gemini summarization
│   │   └── compressor.ts   # Token budget compression
│   ├── storage/            # Output handling
│   │   ├── json.ts         # JSON schema output
│   │   ├── markdown.ts     # Markdown renderer
│   │   └── archive.ts      # Git-based archival
│   ├── api/                # Vercel API routes
│   │   └── changelog.ts    # Main API endpoint
│   ├── types/              # TypeScript definitions
│   │   ├── index.ts        # Re-exports
│   │   ├── changelog.ts    # Entry types
│   │   ├── source.ts       # Source/adapter types
│   │   └── config.ts       # Configuration types
│   ├── config/             # Configuration
│   │   ├── sources.ts      # Source definitions
│   │   └── env.ts          # Environment validation
│   └── index.ts            # Main entry point
├── scripts/
│   ├── run-pipeline.ts     # Manual pipeline trigger
│   └── backfill.ts         # Historical backfill
├── data/
│   ├── changelog/          # Generated changelogs
│   └── archive/            # Historical archive
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

---

### Core Types

#### [NEW] [types/changelog.ts](file:///d:/changelog/main/src/types/changelog.ts)

```typescript
export type Domain = 'tech' | 'business' | 'science' | 'health' | 'politics';
export type Importance = 'major' | 'notable' | 'brief';

export interface ChangelogEntry {
  id: string;
  domain: Domain;
  importance: Importance;
  category: string;        // e.g., "Release", "Funding", "Discovery"
  title: string;
  summary: string;
  sourceUrl: string;
  sourceName: string;
  publishedAt: string;     // ISO date
  processedAt: string;     // ISO date
}

export interface Changelog {
  version: string;
  generatedAt: string;
  cutoffStart: string;     // Training cutoff reference
  cutoffEnd: string;       // Latest entry date
  tokenCount: number;
  entries: ChangelogEntry[];
}
```

#### [NEW] [types/source.ts](file:///d:/changelog/main/src/types/source.ts)

```typescript
export interface RawSourceItem {
  title: string;
  content: string;
  url: string;
  publishedAt: string;
  metadata?: Record<string, unknown>;
}

export interface SourceAdapter {
  name: string;
  domain: Domain;
  fetchLatest(since?: Date): Promise<RawSourceItem[]>;
}
```

---

### Source Adapters

#### [NEW] [adapters/base.ts](file:///d:/changelog/main/src/adapters/base.ts)

Abstract base class with:

- Retry logic with exponential backoff
- Rate limiting
- Error handling and logging
- Common fetch utilities

#### [NEW] [adapters/wikipedia.ts](file:///d:/changelog/main/src/adapters/wikipedia.ts)

- Fetches from Wikipedia Current Events portal
- Parses structured wiki markup
- Extracts dated entries with source links

#### [NEW] [adapters/hackernews.ts](file:///d:/changelog/main/src/adapters/hackernews.ts)

- Uses HN Algolia API for front page stories
- Filters by score threshold (>100)
- Extracts tech-relevant items

#### [NEW] [adapters/arxiv.ts](file:///d:/changelog/main/src/adapters/arxiv.ts)

- Uses arXiv API for recent papers
- Focuses on cs.AI, cs.LG, cs.CL categories
- Extracts abstracts and metadata

#### [NEW] [adapters/reuters.ts](file:///d:/changelog/main/src/adapters/reuters.ts)

- Fetches Reuters RSS feeds
- Parses world news, business, tech sections
- Extracts clean article summaries

#### [NEW] [adapters/github.ts](file:///d:/changelog/main/src/adapters/github.ts)

- Uses GitHub API for trending repos
- Tracks new releases of major projects
- Filters by star velocity

---

### Gemini Pipeline

#### [NEW] [pipeline/summarizer.ts](file:///d:/changelog/main/src/pipeline/summarizer.ts)

Core synthesis logic:

- Uses Gemini 2.5 Flash for cost efficiency
- Structured prompts for consistent output
- Source attribution preservation
- Token counting and budget management

```typescript
export async function synthesize(
  items: RawSourceItem[],
  options: SynthesisOptions
): Promise<ChangelogEntry[]> {
  // 1. Deduplicate similar items
  // 2. Classify by domain
  // 3. Summarize with Gemini
  // 4. Compress to token budget
  // 5. Return structured entries
}
```

---

### API Endpoint

#### [NEW] [api/changelog.ts](file:///d:/changelog/main/src/api/changelog.ts)

Vercel Edge Function:

```typescript
// GET /api/changelog?tier=1&domain=tech&since=2026-01-01
export async function GET(request: Request) {
  const { tier, domain, since } = parseParams(request);
  const changelog = await loadChangelog(tier);
  return Response.json(
    filterChangelog(changelog, { domain, since })
  );
}
```

Query params:

- `tier`: 1 (4k tokens) | 2 (16k tokens) | full
- `domain`: tech | business | science | health | politics
- `since`: ISO date filter

---

## Verification Plan

### Automated Tests

```bash
# Unit tests for adapters and pipeline
pnpm test

# Type checking
pnpm typecheck

# Lint
pnpm lint
```

### Manual Verification

1. **Pipeline Test Run**:

   ```bash
   cd main
   pnpm run pipeline
   ```

   Verify output in `data/changelog/` contains valid JSON with entries from all 5 sources.

2. **API Test**:

   ```bash
   pnpm dev
   # Then in browser/curl:
   curl http://localhost:3000/api/changelog?tier=1
   ```

   Verify JSON response with correct structure.

3. **Token Budget Verification**:
   Check that Tier 1 output is ≤4,000 tokens, Tier 2 is ≤16,000 tokens.

---

## Dependencies

```json
{
  "dependencies": {
    "@google/generative-ai": "^0.21.0",
    "zod": "^3.24.0",
    "nanoid": "^5.0.0",
    "date-fns": "^4.1.0",
    "cheerio": "^1.0.0",
    "rss-parser": "^3.13.0"
  },
  "devDependencies": {
    "typescript": "^5.7.0",
    "vitest": "^2.1.0",
    "tsx": "^4.19.0",
    "@types/node": "^22.0.0",
    "eslint": "^9.0.0",
    "prettier": "^3.4.0"
  }
}
```

---

## Open Questions

> [!IMPORTANT]
> **Gemini API Key**: You'll need a `GEMINI_API_KEY` in `.env`. Using Google Cloud free tier (1M tokens/day Flash).

> [!NOTE]
> **Backfill Strategy**: Initial implementation will focus on forward updates. Historical backfill (6 months) will be a separate Phase 2 task.
