# Changelog Phase 2 — Walkthrough

> Phase 2 Complete: API, Automation & Backfill implemented and verified.

---

## What Was Built

### Vercel API Endpoint

Created `/api/changelog` serverless endpoint:

| Feature | Implementation |
|---------|---------------|
| Query Params | `tier`, `domain`, `since`, `limit` |
| Validation | Zod schemas inline for serverless |
| Caching | `s-maxage=3600, stale-while-revalidate` |
| CORS | Enabled via `vercel.json` headers |

**Files created:**

- [vercel.json](file:///d:/changelog/main/vercel.json) — Vercel config
- [api/changelog.ts](file:///d:/changelog/main/api/changelog.ts) — API handler

---

### GitHub Actions Workflow

Created [`.github/workflows/pipeline.yml`](file:///d:/changelog/.github/workflows/pipeline.yml):

- **Schedule**: Daily at 6 AM UTC
- **Manual Trigger**: With tier selection (tier1/tier2/full)
- **Auto-commit**: Pushes data changes with emoji-prefixed commit message

> [!IMPORTANT]
> Add `GEMINI_API_KEY` as a repository secret before enabling the workflow.

---

### Historical Backfill Script

Created [`scripts/backfill.ts`](file:///d:/changelog/main/scripts/backfill.ts):

```bash
# Usage examples
pnpm tsx scripts/backfill.ts --days 7
pnpm tsx scripts/backfill.ts --start 2026-01-01 --end 2026-01-07
pnpm tsx scripts/backfill.ts --days 30 --tier tier1 --dry-run
```

Features:

- CLI argument parsing with `--start`, `--end`, `--days`
- Rate limiting (1 req/sec between adapters)
- Dry-run mode for testing
- Progress summary on completion

---

## Verification Results

| Check | Status |
|-------|--------|
| TypeScript compilation | ✓ No errors |
| Backfill CLI help | ✓ Works correctly |
| Package scripts | ✓ All defined |

---

## Project Structure (Updated)

```
main/
├── api/
│   └── changelog.ts      # [NEW] Vercel API endpoint
├── scripts/
│   └── backfill.ts       # [NEW] Historical backfill
├── src/                  # (Phase 1 - unchanged)
├── vercel.json           # [NEW] Vercel config
├── package.json          # [MODIFIED] Added scripts
└── ...

.github/
└── workflows/
    └── pipeline.yml      # [NEW] Daily automation
```

---

## How to Use

### Local API Testing

```bash
cd main
pnpm vercel-dev
# Then: curl http://localhost:3000/api/changelog?tier=tier1
```

### Run Backfill

```bash
cd main
pnpm tsx scripts/backfill.ts --days 7
```

### Deploy to Vercel

```bash
cd main
vercel deploy
```

---

## Next Steps (Phase 3 — Optional)

1. [ ] Add unit tests for API and pipeline
2. [ ] Implement Redis/KV caching for production
3. [ ] Add webhook for real-time updates
4. [ ] Create dashboard UI for monitoring
