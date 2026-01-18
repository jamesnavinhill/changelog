# Changelog Phase 3 - Tasks

Continuing from Phase 2 (API, automation, backfill complete). Phase 3 focuses on polish and expansion.

## Phase 3: Polish & Expansion

- [x] **Additional Source Adapters**
  - [x] Product Hunt adapter (Tech/Business)
  - [x] TechCrunch adapter (Tech/Business)
  - [x] WHO Disease Outbreak adapter (Health)
  - [x] PubMed Trending adapter (Health/Science)
  - [x] TLDR Newsletter adapter (Tech)

- [x] **Quality Scoring & Filtering**
  - [x] Add `qualityScore` field to entries (0-100)
  - [x] Implement scoring in summarizer (source reliability, freshness, detail)
  - [x] Add `minQuality` filter to API endpoint
  - [x] Sort entries by quality+importance

- [x] **SDK / NPM Package**
  - [x] Create `@changelog/sdk` package structure
  - [x] Implement TypeScript client with typed responses
  - [x] Add convenience methods (getByDomain, getRecent, etc.)
  - [x] Publish to npm (or prepare for publishing)

- [x] **Documentation & Examples**
  - [x] Expand README with API usage examples
  - [x] Create example integration snippets
  - [x] Add troubleshooting guide
  - [x] Document environment setup for contributors

- [x] **Verification**
  - [x] TypeScript compilation passes
  - [x] All new adapters fetch data successfully
  - [x] API returns quality-filtered results
  - [x] SDK client works with published API
