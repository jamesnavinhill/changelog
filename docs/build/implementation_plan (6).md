# Changelog DX Dashboard UI

A professional developer experience dashboard for monitoring, configuring, and testing the Changelog pipeline. Built with Next.js 15, shadcn/ui, and a warm dark theme.

## User Review Required

> [!IMPORTANT]
> **Separate Package**: The UI will be a standalone package at `main/ui/` with its own `package.json` and `pnpm-lock.yaml`, similar to the SDK. Vercel will deploy from `main/` and serve both the API routes and the UI.

> [!IMPORTANT]  
> **Theme Decision**: Dark default with warm off-black (`#1a1918`) and off-white (`#faf9f7`) accent palette. Please confirm you're happy with this direction.

---

## Architecture Overview

```
main/
├── api/           # Existing Vercel API routes
├── sdk/           # Existing NPM SDK package
├── src/           # Existing pipeline source
├── ui/            # NEW: Next.js dashboard app
│   ├── app/       # App Router pages
│   ├── components/# shadcn + custom components
│   ├── lib/       # Utilities, API client
│   └── styles/    # Global CSS, theme tokens
├── package.json   # Root package
└── vercel.json    # Updated for UI routing
```

---

## Proposed Changes

### [NEW] UI Package Setup

#### [NEW] [package.json](file:///d:/changelog/main/ui/package.json)

- Next.js 15 with App Router, TypeScript, Tailwind CSS
- shadcn/ui components (copy-paste, fully customizable)
- Dependencies: `next`, `react`, `tailwindcss`, `lucide-react`, `clsx`, `tailwind-merge`

#### [NEW] [tailwind.config.ts](file:///d:/changelog/main/ui/tailwind.config.ts)

Custom warm color palette:

```typescript
colors: {
  background: { DEFAULT: '#1a1918', light: '#faf9f7' },
  foreground: { DEFAULT: '#faf9f7', light: '#1a1918' },
  accent: { DEFAULT: '#d4a574', muted: '#8b7355' },
  border: { DEFAULT: '#2d2a28', light: '#e5e2df' },
}
```

#### [NEW] [components.json](file:///d:/changelog/main/ui/components.json)

shadcn/ui configuration with CSS variables for theming

---

### Core Layout Components

#### [NEW] [app/layout.tsx](file:///d:/changelog/main/ui/app/layout.tsx)

- Root layout with theme provider
- Sidebar navigation scaffold
- Dark mode as default, toggle support

#### [NEW] [components/sidebar.tsx](file:///d:/changelog/main/ui/components/sidebar.tsx)

Navigation menu with sections:

- **Dashboard** - Overview and health
- **Sources** - Adapter management  
- **Pipeline** - Stage visualizer
- **Entries** - Browse changelog data
- **Settings** - Configuration panel

#### [NEW] [components/theme-toggle.tsx](file:///d:/changelog/main/ui/components/theme-toggle.tsx)

Dark/light mode toggle using `next-themes`

---

### Dashboard Page (Priority: High)

#### [NEW] [app/page.tsx](file:///d:/changelog/main/ui/app/page.tsx)

Overview dashboard with cards:

| Card | Data Source | Purpose |
|------|-------------|---------|
| Pipeline Health | Last run timestamp, duration, success/fail | Quick status check |
| Source Summary | Count of adapters, enabled/disabled | Adapter overview |
| Entry Stats | Total entries, by domain, by importance | Content volume |
| Token Budget | Current vs tier limits (4k/16k/∞) | Capacity planning |

---

### Sources Page (Priority: High)

#### [NEW] [app/sources/page.tsx](file:///d:/changelog/main/ui/app/sources/page.tsx)

Grid of source adapter cards showing:

- Adapter name and domain badge
- Last fetch time and item count
- Rate limit configuration
- Enable/disable toggle
- Error state if applicable

---

### Pipeline Page (Priority: High)

#### [NEW] [app/pipeline/page.tsx](file:///d:/changelog/main/ui/app/pipeline/page.tsx)

Visual pipeline flow diagram:

```
[Sources] → [Parse] → [Dedupe] → [Classify] → [Summarize] → [Compress] → [Output]
   10         10         8          8            8             6           6
```

Each stage shows:

- Input/output item counts
- Processing time
- Stage-specific metrics (e.g., dedupe similarity threshold, compression ratio)

---

### Entries Page (Priority: Medium)

#### [NEW] [app/entries/page.tsx](file:///d:/changelog/main/ui/app/entries/page.tsx)

Searchable data table with:

- Text search across title/summary
- Domain filter dropdown
- Importance filter (major/notable/brief)
- Quality score range slider
- Pagination

#### [NEW] [app/entries/[id]/page.tsx](file:///d:/changelog/main/ui/app/entries/[id]/page.tsx)

Entry detail view with full content and source attribution

---

### Settings Page (Priority: Medium)

#### [NEW] [app/settings/page.tsx](file:///d:/changelog/main/ui/app/settings/page.tsx)

Configuration panels:

- **Tier Selection**: tier1 / tier2 / full with token budget display
- **Pipeline Config**: `dedupeThreshold`, `maxEntriesPerDomain`
- **API Overview**: Endpoint URLs, example curl commands
- **Environment**: Masked display of configured env vars

---

### MODIFY Vercel Configuration

#### [MODIFY] [vercel.json](file:///d:/changelog/main/vercel.json)

Update routing for UI:

```json
{
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/$1" },
    { "source": "/(.*)", "destination": "/ui/$1" }
  ]
}
```

Or configure `builds` to include both API and Next.js UI.

---

### Shared API Client

#### [NEW] [lib/api.ts](file:///d:/changelog/main/ui/lib/api.ts)

Internal API client for dashboard:

- Fetch latest changelog data
- Load source configurations
- Read pipeline metrics (if we add a metrics endpoint)

---

## Component Library

Using shadcn/ui components (installed via CLI):

- `button` - Actions and toggles
- `card` - Dashboard panels
- `table` - Entry browser
- `badge` - Domain/importance labels
- `switch` - Enable/disable toggles
- `slider` - Quality score filter
- `select` - Dropdown filters
- `input` - Search and text inputs
- `tabs` - Settings sections
- `separator` - Visual dividers
- `tooltip` - Help text

---

## Verification Plan

### Automated Tests

Since this is a new UI package, we'll verify through build and type checking:

```bash
# From main/ui directory
cd d:\changelog\main\ui
pnpm install
pnpm build        # Next.js production build
pnpm typecheck    # TypeScript strict mode
```

### Manual Verification

1. **Dev Server**: `pnpm dev` → Navigate to `http://localhost:3000`
2. **Theme Toggle**: Click toggle → verify dark/light switch works
3. **Navigation**: Click each sidebar item → verify page loads
4. **Dashboard**: Verify cards render (may show "no data" initially)
5. **Responsive**: Resize window → verify layout adapts

### Vercel Deployment Preview

Once changes are pushed:

1. Vercel will auto-deploy preview
2. Verify `/api/changelog` still works
3. Verify UI root URL loads dashboard
4. Test on mobile viewport

---

## File Summary

| Type | Count | Directory |
|------|-------|-----------|
| New Files | ~25 | `main/ui/` |
| Modified | 1 | `main/vercel.json` |

---

## Questions for You

1. **Custom New API Endpoints**: Should I add new internal API routes for the UI (e.g., `/api/pipeline/status`, `/api/sources/config`), or should the UI read from the existing data files directly?

2. **Real-time Updates**: Any interest in WebSocket/SSE for live pipeline progress, or is polling/manual refresh sufficient for dogfooding?

3. **Auth for UI**: Should the dashboard require any authentication, or is it open access since it's for internal DX use?
