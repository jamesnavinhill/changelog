# Changelog: Architecture Plan

> A continuously updated knowledge layer for LLMs — like Context7, but for real-time world knowledge.

---

## The Insight

**The Problem**: LLM knowledge is frozen at training cutoff (typically ~6 months stale). Current solutions (per-query search, full retraining) are either slow/costly or impractical.

**The Key Realization**: Curated, high-quality knowledge aggregators already exist. We don't need to build complex ingestion pipelines from scratch — we need to **synthesize existing curated sources** into LLM-consumable formats.

**Core Principle**: Simple → Clean → Robust → Safe

---

## Decisions Made

| Question | Decision |
|----------|----------|
| **Target Audience** | Developer tool and potential product |
| **Real-time Priority** | LOW — focus on filling the training cutoff gap (~6 months), not live events |
| **Hosting** | Free tier stack: GitHub, Vercel, Google Cloud, Gemini models |
| **Human Review** | Automated with human review for calibration; goal is full automation |
| **Delivery** | API endpoint (primary), with file export option |
| **Domains** | Tech, Business, Science, Health, Politics |

---

## The Source-First Strategy

> **Core Insight**: Leverage existing curated sources to dramatically simplify our pipeline. Our value-add is synthesis and LLM-optimized delivery, not raw data collection.

### Tier 1: Pre-Curated Knowledge Sources (HIGH VALUE)

These sources already do the hard work of filtering, verifying, and summarizing:

| Source | Domain(s) | Why It's Gold | Update Freq |
|--------|-----------|---------------|-------------|
| **[Wikipedia Current Events](https://en.wikipedia.org/wiki/Portal:Current_events)** | All | Human-curated, neutral, structured, global | Daily |
| **[arXiv Sanity](https://arxiv-sanity-lite.com/)** | Science/Tech | Pre-filtered papers by relevance/citations | Daily |
| **[Hacker News Front Page](https://news.ycombinator.com/)** | Tech | Community-curated, high signal | Real-time |
| **[Product Hunt](https://www.producthunt.com/)** | Tech/Business | New product launches, curated | Daily |
| **[TechCrunch](https://techcrunch.com/)** | Tech/Business | Startup/funding news, editorial | Daily |
| **[WHO Disease Outbreak News](https://www.who.int/emergencies/disease-outbreak-news)** | Health | Official, authoritative | As needed |
| **[CDC MMWR](https://www.cdc.gov/mmwr/)** | Health | Weekly health reports | Weekly |
| **[NIH News](https://www.nih.gov/news-events)** | Health/Science | Research breakthroughs | Weekly |
| **[Reuters World News](https://www.reuters.com/world/)** | Politics/Business | Wire service, fast, factual | Real-time |
| **[AP News](https://apnews.com/)** | Politics/Business | Wire service, neutral | Real-time |
| **[The Economist Espresso](https://www.economist.com/the-world-in-brief)** | All | Daily briefing, curated | Daily |
| **[Morning Brew](https://www.morningbrew.com/)** | Business | Already summarized | Daily |
| **[TLDR Newsletter](https://tldr.tech/)** | Tech | Already LLM-friendly format | Daily |
| **[GitHub Trending](https://github.com/trending)** | Tech | What developers care about | Daily |
| **[PubMed Trending](https://pubmed.ncbi.nlm.nih.gov/trending/)** | Health/Science | Research papers | Weekly |

### Tier 2: Structured APIs (MEDIUM EFFORT)

Official APIs that provide structured data with minimal parsing:

| Source | Domain | Data Type |
|--------|--------|-----------|
| **Wikipedia API** | All | Recent changes, current events parsing |
| **arXiv API** | Science | Paper metadata, abstracts |
| **SEC EDGAR** | Business | Filings, 8-Ks, earnings |
| **GitHub API** | Tech | Releases, trending repos |
| **PubMed API** | Health/Science | Paper abstracts |
| **Google News RSS** | All | Headlines by category |

### Tier 3: Raw Sources (AVOID INITIALLY)

Complex ingestion, high noise — only if Tier 1-2 don't cover a domain:

- Direct social media scraping
- Arbitrary website crawling
- Paywalled content

---

## Simplified Architecture (Option B)

Since we're leveraging curated sources, the architecture simplifies significantly:

```
┌─────────────────────────────────────────────────────────────────┐
│                        SOURCE LAYER                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Wikipedia    │  │ arXiv/       │  │ News Wires   │  ...     │
│  │ Current      │  │ PubMed       │  │ (AP/Reuters) │          │
│  │ Events       │  │ Trending     │  │              │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
└─────────┼─────────────────┼─────────────────┼───────────────────┘
          │                 │                 │
          ▼                 ▼                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                      SYNTHESIS LAYER                            │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    Gemini Pipeline                        │  │
│  │  1. Parse & normalize each source                         │  │
│  │  2. Deduplicate across sources                            │  │
│  │  3. Classify by domain (tech/business/science/health/pol) │  │
│  │  4. Summarize with source attribution                     │  │
│  │  5. Compress to token budget per tier                     │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                      STORAGE LAYER                              │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐         │
│  │ Tier 1      │    │ Tier 2      │    │ Archive     │         │
│  │ (4k tokens) │    │ (Full)      │    │ (Historical)│         │
│  │ JSON/MD     │    │ JSON/MD     │    │ Git repo    │         │
│  └─────────────┘    └─────────────┘    └─────────────┘         │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                      DELIVERY LAYER                             │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐         │
│  │ REST API    │    │ SDK/Package │    │ Static      │         │
│  │ (Vercel)    │    │ (pnpm/pip)  │    │ Export      │         │
│  └─────────────┘    └─────────────┘    └─────────────┘         │
└─────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack (Free Tier Optimized)

| Component | Choice | Cost |
|-----------|--------|------|
| **Runtime** | Python (data pipeline) + TypeScript (API) | Free |
| **LLM** | Gemini 2.5 Flash/Pro (Google Cloud free tier) | Free* |
| **Scheduling** | GitHub Actions (cron) | Free |
| **Storage** | GitHub repo (versioned changelogs) | Free |
| **API Hosting** | Vercel (Edge Functions) | Free |
| **Search/Backup** | Google Cloud (optional Vector DB) | Free tier |

*Gemini free tier: 1M tokens/day (Flash), 50 requests/day (Pro)

---

## Changelog Output Format

Standardized, LLM-optimized output:

```markdown
# Changelog: 2026-01-07

> Knowledge updates since LLM training cutoff. Last updated: 2026-01-07T22:00Z

## Tech

### Major
- **[Release]** React 20 released with native signals support
  - Source: [React Blog](url) | 2026-01-06

### Notable
- **[Funding]** Anthropic raises $3B Series D at $60B valuation
  - Source: [TechCrunch](url) | 2026-01-05
  
### Brief
- Next.js 15.2 adds Turbopack as default — [link](url)
- VS Code January update with Copilot improvements — [link](url)

---

## Science
...

## Health
...

## Business
...

## Politics
...
```

---

## Initial Backfill Strategy

Since the goal is filling the ~6-month training cutoff gap:

1. **One-time backfill**: Generate changelog for the gap period using Wikipedia Current Events archive + major news archives
2. **Then recurring**: Daily/weekly updates going forward

```
Training Cutoff (Aug 2025) ──────────────────> Today (Jan 2026)
        │                                           │
        │  BACKFILL (one-time)                     │
        │  • Wikipedia Current Events archive       │
        │  • Major releases/announcements           │
        │  • Key world events                       │
        └───────────────────────────────────────────┘
                                                    │
                                                    ▼
                                          RECURRING (daily/weekly)
                                          • Live source monitoring
                                          • Incremental updates
```

---

## Quality & Safety

| Risk | Mitigation |
|------|------------|
| **Hallucination** | Source citation required; link to originals |
| **Bias** | Multiple sources per event; neutral wire services (AP/Reuters) |
| **Staleness** | Timestamp everything; clear freshness indicators |
| **Source failure** | Redundant sources per domain; graceful degradation |

---

## Implementation Phases

### Phase 1: Foundation (Week 1)

- [ ] Set up GitHub repo structure
- [ ] Create source adapters for 5 priority sources (Wikipedia Current Events, HN, arXiv, Reuters, GitHub Trending)
- [ ] Build Gemini synthesis pipeline
- [ ] Define output schema (JSON + Markdown)
- [ ] Manual test run

### Phase 2: Automation (Week 2)

- [ ] GitHub Actions cron job (daily)
- [ ] Vercel API deployment
- [ ] Basic monitoring/alerting
- [ ] One-time backfill for training cutoff gap

### Phase 3: Polish (Week 3-4)

- [ ] Add remaining sources per domain
- [ ] Quality scoring and filtering
- [ ] SDK/package for easy integration
- [ ] Documentation and examples

### Phase 4: Product (Future)

- [ ] User accounts and personalization
- [ ] Domain-specific endpoints
- [ ] Usage analytics
- [ ] Paid tiers

---

## Open Items

1. **Backfill depth**: How far back should the initial backfill go? Full 6 months at least

2. **Update frequency**: Daily seems right for most domains. Weekly for slower domains (science papers)? yes

3. **Token tiers**: Proposed 4k (Tier 1) / 16k (Tier 2) / unlimited (Archive). Does this mapping make sense? sounds right, can be adjusted later if required

4. **Branding**: "Changelog" as final name, or something more descriptive? im open, thought of up2/ changelog/ any ideas?

---

*Ready to proceed with Phase 1 implementation.*
