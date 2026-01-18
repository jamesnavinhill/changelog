# Changelog Phase 2 - Tasks

Continuing from Phase 1 (foundation complete). Phase 2 focuses on API, automation, and backfill.

## Phase 2: API, Automation & Backfill

- [x] **Vercel API Routes**
  - [x] Convert project to Vercel-compatible structure
  - [x] Create `/api/changelog` GET endpoint
  - [x] Add query param handlers (tier, domain, since, limit)
  - [x] Add CORS and caching headers

- [x] **GitHub Actions Workflow**
  - [x] Create `.github/workflows/pipeline.yml`
  - [x] Configure daily cron schedule
  - [x] Add data commit on success
  - [x] Set up secrets for GEMINI_API_KEY

- [x] **Historical Backfill Script**
  - [x] Create `scripts/backfill.ts`
  - [x] Implement date range iteration
  - [x] Add rate limiting for API calls
  - [x] Merge entries with existing archives

- [x] **Verification**
  - [x] Test API locally with Vercel CLI
  - [x] Verify GitHub Actions workflow syntax
  - [x] Run backfill for 1 sample date
