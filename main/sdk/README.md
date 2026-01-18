# @changelog/sdk

TypeScript client for the Changelog API - a continuously updated knowledge layer for LLMs.

## Installation

```bash
npm install @changelog/sdk
# or
pnpm add @changelog/sdk
```

## Quick Start

```typescript
import { ChangelogClient } from '@changelog/sdk';

const client = new ChangelogClient();

// Get all changelog entries
const changelog = await client.getChangelog();
console.log(`Found ${changelog.entries.length} entries`);

// Get tech news only
const techNews = await client.getByDomain('tech');

// Get high-quality entries (score >= 70)
const quality = await client.getHighQuality(70);

// Get recent entries
const recent = await client.getRecent(10);
```

## API Reference

### ChangelogClient

```typescript
const client = new ChangelogClient(baseUrl?: string);
```

#### Methods

| Method | Description |
|--------|-------------|
| `getChangelog(options?)` | Get full changelog with optional filters |
| `getByDomain(domain, limit?)` | Get entries for a specific domain |
| `getRecent(limit?)` | Get most recent entries |
| `getTier(tier)` | Get changelog within token budget |
| `getHighQuality(minScore?, limit?)` | Get entries with quality >= threshold |
| `getSince(date, options?)` | Get entries after a date |

#### Options

```typescript
interface ChangelogOptions {
  tier?: 'tier1' | 'tier2' | 'full';
  domain?: 'tech' | 'business' | 'science' | 'health' | 'politics';
  since?: string;    // ISO date
  limit?: number;    // 1-100
  minQuality?: number; // 0-100
}
```

## Types

```typescript
import type { Domain, Importance, Tier, Changelog, ChangelogEntry } from '@changelog/sdk';
```

## License

MIT
