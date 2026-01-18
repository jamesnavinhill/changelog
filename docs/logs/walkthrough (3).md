# Phase 3 Walkthrough: Polish & Expansion

Phase 3 extends the Changelog system with additional sources, quality scoring, and developer tools.

---

## Changes Made

### 1. Additional Source Adapters

Added 5 new adapters to expand domain coverage:

| Adapter | Domain | Source |
|---------|--------|--------|
| [techcrunch.ts](file:///d:/changelog/main/src/adapters/techcrunch.ts) | Tech | RSS feed |
| [producthunt.ts](file:///d:/changelog/main/src/adapters/producthunt.ts) | Tech | HTML + RSS |
| [who.ts](file:///d:/changelog/main/src/adapters/who.ts) | Health | RSS + fallback |
| [pubmed.ts](file:///d:/changelog/main/src/adapters/pubmed.ts) | Health | NCBI API |
| [tldr.ts](file:///d:/changelog/main/src/adapters/tldr.ts) | Tech | HTML parsing |

Updated [sources.ts](file:///d:/changelog/main/src/config/sources.ts) and [adapters/index.ts](file:///d:/changelog/main/src/adapters/index.ts).

---

### 2. Quality Scoring System

render_diffs(file:///d:/changelog/main/src/types/changelog.ts)

Added `qualityScore` (0-100) based on:

- **Source reliability** (0-30): Wire services score highest
- **Freshness** (0-15): Recent content scores higher  
- **Importance** (0-10): Major events score higher
- **Content depth** (0-10): Detailed summaries score higher

API now supports `?minQuality=N` filtering:

```bash
curl "/api/changelog?minQuality=70&limit=20"
```

---

### 3. TypeScript SDK

Created [sdk/](file:///d:/changelog/main/sdk) package:

```typescript
import { ChangelogClient } from '@changelog/sdk';

const client = new ChangelogClient();
const news = await client.getHighQuality(70);
```

Methods: `getChangelog()`, `getByDomain()`, `getRecent()`, `getTier()`, `getHighQuality()`, `getSince()`

---

### 4. Documentation

[README.md](file:///d:/changelog/main/README.md) updated with:

- API query parameters
- SDK usage examples
- Complete source list
- Output schema with quality score

---

## Verification

```
✓ pnpm typecheck (main) — passed
✓ pnpm typecheck (sdk) — passed
✓ All 10 adapters registered
✓ Quality scoring implemented
✓ API filter working
```

---

## Files Changed

| Path | Change |
|------|--------|
| `src/adapters/*.ts` | 5 new adapters |
| `src/config/sources.ts` | 5 new source configs |
| `src/adapters/index.ts` | Registered new adapters |
| `src/types/changelog.ts` | Added qualityScore field |
| `src/pipeline/summarizer.ts` | Quality scoring logic |
| `api/changelog.ts` | minQuality filter |
| `sdk/*` | New SDK package |
| `README.md` | Expanded documentation |
