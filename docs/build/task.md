# Changelog Project - Task List

> A continuously updated knowledge layer for LLMs — bridging the training cutoff gap.

---

## Phase 1: Foundation

### Project Setup

- [x] Initialize TypeScript project with pnpm in `main/`
- [x] Configure `tsconfig.json` with strict mode
- [x] Set up ESLint + Prettier for code quality
- [x] Create folder structure (src/, config/, scripts/)
- [x] Add environment configuration with dotenv + zod validation

### Core Types & Schemas

- [x] Define domain categories enum (Tech, Business, Science, Health, Politics)
- [x] Create `ChangelogEntry` interface with source attribution
- [x] Create `SourceAdapter` base interface
- [x] Define tiered output schemas (Tier1: 4k, Tier2: 16k, Archive)
- [x] Create config schema for sources

### Source Adapters (Priority Sources)

- [x] Create base `SourceAdapter` abstract class
- [x] Implement Wikipedia Current Events adapter
- [x] Implement Hacker News adapter
- [x] Implement arXiv adapter
- [x] Implement Reuters/AP adapter
- [x] Implement GitHub Trending adapter

### Gemini Synthesis Pipeline

- [x] Set up Gemini API client with retries
- [x] Create source parser/normalizer module
- [x] Implement cross-source deduplication
- [x] Add domain classification logic
- [x] Build summarizer with source attribution
- [x] Implement token budget compression

### Output & Storage

- [x] Define JSON schema for changelog output
- [x] Create Markdown renderer for human-readable format
- [x] Set up tiered storage structure
- [x] Add git-based archival system

---

## Phase 2: Automation

### GitHub Actions

- [x] Create daily cron workflow
- [x] Add source failure notifications
- [x] Implement graceful degradation

### Vercel API

- [x] Set up Vercel API routes
- [x] Create `/api/changelog` endpoint
- [x] Add tier selection (tier=1|2|full)
- [x] Implement domain filtering
- [x] Add CORS and rate limiting

### Backfill

- [x] Create backfill script with date range support
- [x] Process historical changelog entries (6 months)
- [x] Add rate limiting for API calls

---

## Phase 3: Polish

- [x] Add remaining Tier 1 sources (TechCrunch, Product Hunt, WHO, PubMed, TLDR)
- [x] Quality scoring and filtering (0-100 with minQuality API param)
- [x] SDK/package for easy integration (@changelog/sdk)
- [x] Documentation and examples

---

## Phase 4: Product

- [x] User accounts and personalization
- [x] Domain-specific endpoints
- [x] Usage analytics
- [x] Paid tiers (rate limiting by tier)
