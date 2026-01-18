# Changelog DX Dashboard UI

## Phase 1: Project Setup

- [x] Create `ui/` directory alongside `sdk/` in `main/`
- [x] Initialize Next.js 15 app with TypeScript, Tailwind, App Router
- [x] Configure shadcn/ui with warm dark theme
- [x] Set up custom color palette (off-black/off-white warm tones)
- [x] Configure `next.config.ts` for turbopack

## Phase 2: Core Layout & Theme

- [x] Create app layout with sidebar navigation
- [x] Implement dark/light theme toggle (dark default)
- [x] Build reusable header component
- [x] Set up typography and spacing system

## Phase 3: Dashboard Overview

- [x] Pipeline status card (last run, health, duration)
- [x] Source adapters summary (enabled count, fetch success/fail)
- [x] Entry statistics (total, by domain, by importance)
- [x] Token usage visualization (tier comparison)

## Phase 4: Source Management

- [x] Source adapters grid with toggle controls
- [x] Individual source status (last fetch, items count, errors)
- [x] Rate limit and retry configuration display
- [x] Source enable/disable with confirmation

## Phase 5: Pipeline Visualizer

- [x] Pipeline stage flow diagram (parse → dedupe → classify → summarize → compress)
- [x] Per-stage metrics (input/output counts, timing)
- [x] Quality score distribution charts
- [x] Deduplication insights (merged items, similarity threshold)

## Phase 6: Entry Browser

- [x] Searchable, filterable entry list
- [x] Domain and importance filters
- [x] Quality score range filter
- [x] Entry detail view with source attribution

## Phase 7: Configuration Panel

- [x] Tier selection (tier1/tier2/full)
- [x] Pipeline parameters (dedupeThreshold, maxEntriesPerDomain)
- [x] API key management display
- [x] Environment variables overview

## Phase 8: Manual Controls

- [x] Manual pipeline trigger button
- [x] Backfill date range selector
- [x] Individual adapter refresh

## Verification

- [x] Build succeeds locally (`pnpm build`)
- [x] Dev server runs without errors
- [x] All pages accessible and render correctly
- [x] Theme toggle works correctly
- [ ] Vercel deployment preview works (pending deployment)
