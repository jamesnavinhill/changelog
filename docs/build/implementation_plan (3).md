# Changelog Phase 2: API, Automation & Backfill

> Continuing from Phase 1 (foundation complete). Building production-ready deployment and automation.

---

## Overview

Phase 2 adds:

1. **Vercel API endpoint** — Serve changelogs via `/api/changelog`
2. **GitHub Actions workflow** — Daily automated pipeline runs
3. **Historical backfill** — Populate archive with past data

---

## Proposed Changes

### Vercel API Setup

#### [MODIFY] [package.json](file:///d:/changelog/main/package.json)

Add Vercel dev dependency and scripts:

```json
{
  "scripts": {
    "vercel-dev": "vercel dev"
  },
  "devDependencies": {
    "vercel": "^41.0.0"
  }
}
```

#### [NEW] [vercel.json](file:///d:/changelog/main/vercel.json)

Vercel configuration:

```json
{
  "functions": {
    "api/**/*.ts": {
      "runtime": "@vercel/node@3"
    }
  },
  "rewrites": [
    { "source": "/api/changelog", "destination": "/api/changelog" }
  ]
}
```

#### [NEW] [api/changelog.ts](file:///d:/changelog/main/api/changelog.ts)

Serverless API endpoint:

- Validates query params with `ApiQuerySchema`
- Loads changelog JSON from filesystem/storage
- Filters by domain, tier, since date
- Returns JSON with cache headers

```typescript
// GET /api/changelog?tier=tier1&domain=tech&since=2026-01-01&limit=50
export default async function handler(req, res) {
  const query = ApiQuerySchema.parse(req.query);
  const changelog = await loadLatestChangelog(query.tier);
  const filtered = filterChangelog(changelog, query);
  res.setHeader('Cache-Control', 's-maxage=3600');
  return res.json(filtered);
}
```

---

### GitHub Actions Workflow

#### [NEW] [.github/workflows/pipeline.yml](file:///d:/changelog/.github/workflows/pipeline.yml)

Daily automated pipeline:

```yaml
name: Changelog Pipeline

on:
  schedule:
    - cron: '0 6 * * *'  # 6 AM UTC daily
  workflow_dispatch:

jobs:
  run-pipeline:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
        working-directory: main
      - run: pnpm pipeline
        working-directory: main
        env:
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
      - name: Commit changes
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add main/data/
          git diff --staged --quiet || git commit -m "chore: daily changelog $(date +%Y-%m-%d)"
          git push
```

---

### Historical Backfill Script

#### [NEW] [scripts/backfill.ts](file:///d:/changelog/main/scripts/backfill.ts)

Backfill logic:

- Takes `--start` and `--end` date args
- Iterates through date range
- Calls adapters with date filters (where supported)
- Rate limits API calls (1 request/second)
- Merges with existing archive

---

## Verification Plan

### Automated Tests

```bash
# TypeScript compilation
cd main && pnpm typecheck

# Lint check
pnpm lint
```

### Local API Testing

```bash
# Install Vercel CLI (if not present)
pnpm add -D vercel

# Start local dev server
cd main && pnpm vercel-dev

# Test API endpoint
curl "http://localhost:3000/api/changelog"
curl "http://localhost:3000/api/changelog?tier=tier1&domain=tech"
```

### GitHub Actions Validation

```bash
# Validate workflow syntax (requires act CLI or GitHub UI)
# Or push to branch and check Actions tab
```

### Manual Verification (User)

1. After implementation, run `pnpm vercel-dev` in `main/` directory
2. Open browser to `http://localhost:3000/api/changelog`
3. Verify JSON response contains changelog entries
4. Test query params: `?tier=tier1`, `?domain=tech`, `?since=2026-01-01`

---

## Dependencies

Adding Vercel as dev dependency for local development and deployment.

---

> [!IMPORTANT]
> **GitHub Secrets**: You'll need to add `GEMINI_API_KEY` as a repository secret for the Actions workflow to run successfully.
