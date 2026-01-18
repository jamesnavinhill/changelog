# Next.js Root Migration

Consolidate the Next.js app from `main/ui/` to `main/` root, and convert Vercel API functions to Next.js API routes so everything deploys together under one Vercel project.

## Current Structure

```
main/
├── api/                   # Vercel serverless functions (old style)
│   ├── analytics.ts
│   ├── changelog.ts
│   ├── auth/
│   │   ├── register.ts
│   │   └── validate.ts
│   ├── changelog/
│   │   └── [domain].ts
│   └── user/
│       └── preferences.ts
├── src/                   # Backend pipeline code (adapters, types, middleware)
├── ui/                    # Next.js app (currently isolated)
│   ├── src/
│   │   ├── app/          # Next.js pages
│   │   ├── components/   # UI components + shadcn
│   │   └── lib/          # Utils
│   ├── package.json      # Next.js dependencies
│   ├── next.config.ts
│   ├── tsconfig.json
│   ├── components.json   # shadcn config
│   └── ...
├── package.json          # Pipeline dependencies
└── vercel.json           # Old config (API routes only)
```

## Target Structure

```
main/
├── src/
│   ├── app/              # Next.js app dir (moved from ui/src/app)
│   │   ├── api/          # Next.js API routes (converted from api/)
│   │   │   ├── analytics/route.ts
│   │   │   ├── changelog/route.ts
│   │   │   ├── changelog/[domain]/route.ts
│   │   │   ├── auth/register/route.ts
│   │   │   ├── auth/validate/route.ts
│   │   │   └── user/preferences/route.ts
│   │   ├── entries/page.tsx
│   │   ├── pipeline/page.tsx
│   │   ├── settings/page.tsx
│   │   ├── sources/page.tsx
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css
│   ├── components/       # UI components (moved from ui/src/components)
│   ├── lib/              # Utils (moved from ui/src/lib)
│   ├── adapters/         # Backend pipeline (unchanged)
│   ├── config/           # Backend config (unchanged)
│   ├── middleware/       # Auth/analytics middleware (unchanged)
│   ├── pipeline/         # Pipeline logic (unchanged)
│   ├── storage/          # Storage (unchanged)
│   └── types/            # Types (unchanged)
├── public/               # Static assets (moved from ui/public)
├── package.json          # Merged dependencies
├── tsconfig.json         # Updated for Next.js
├── next.config.ts        # Next.js config
├── components.json       # shadcn config
├── postcss.config.mjs    # PostCSS for Tailwind
├── eslint.config.mjs     # ESLint
└── vercel.json           # Updated for Next.js framework
```

---

## Proposed Changes

### Phase 1: Move Next.js Config Files to Root

#### [NEW] [next.config.ts](file:///d:/changelog/main/next.config.ts)

Simple Next.js config (no turbopack root override needed anymore).

#### [MOVE] [postcss.config.mjs](file:///d:/changelog/main/postcss.config.mjs)

Copy from `ui/postcss.config.mjs`.

#### [MOVE] [eslint.config.mjs](file:///d:/changelog/main/eslint.config.mjs)

Copy from `ui/eslint.config.mjs`.

#### [MOVE] [components.json](file:///d:/changelog/main/components.json)

Copy from `ui/components.json`.

#### [MOVE] [next-env.d.ts](file:///d:/changelog/main/next-env.d.ts)

Copy from `ui/next-env.d.ts`.

---

### Phase 2: Move UI Source Files

#### Move `ui/src/app/*` to `main/src/app/`

Move all Next.js pages:

- `layout.tsx`, `page.tsx`, `globals.css`, `favicon.ico`
- `entries/page.tsx`
- `pipeline/page.tsx`
- `settings/page.tsx`
- `sources/page.tsx`

#### Move `ui/src/components/*` to `main/src/components/`

All UI components and the `ui/` subdirectory with shadcn components.

#### Move `ui/src/lib/*` to `main/src/lib/`

Utility functions (`utils.ts`).

#### Move `ui/public/*` to `main/public/`

Static assets (favicon, icons, etc.).

---

### Phase 3: Convert API Functions to Next.js API Routes

Next.js App Router uses Route Handlers in `src/app/api/` with `route.ts` files:

#### [NEW] [route.ts](file:///d:/changelog/main/src/app/api/changelog/route.ts)

Convert `api/changelog.ts` → Next.js Route Handler using `NextRequest`/`NextResponse`.

#### [NEW] [route.ts](file:///d:/changelog/main/src/app/api/changelog/[domain]/route.ts)

Convert `api/changelog/[domain].ts` → Next.js dynamic route handler.

#### [NEW] [route.ts](file:///d:/changelog/main/src/app/api/analytics/route.ts)

Convert `api/analytics.ts`.

#### [NEW] [route.ts](file:///d:/changelog/main/src/app/api/auth/register/route.ts)

Convert `api/auth/register.ts`.

#### [NEW] [route.ts](file:///d:/changelog/main/src/app/api/auth/validate/route.ts)

Convert `api/auth/validate.ts`.

#### [NEW] [route.ts](file:///d:/changelog/main/src/app/api/user/preferences/route.ts)

Convert `api/user/preferences.ts`.

---

### Phase 4: Update Configuration

#### [MODIFY] [package.json](file:///d:/changelog/main/package.json)

Merge dependencies from `ui/package.json`:

- Add Next.js, React, shadcn dependencies
- Add `next dev`, `next build`, `next start` scripts
- Keep existing pipeline dependencies

#### [MODIFY] [tsconfig.json](file:///d:/changelog/main/tsconfig.json)

Update for Next.js App Router with path aliases.

#### [MODIFY] [vercel.json](file:///d:/changelog/main/vercel.json)

Update to use Next.js framework detection, remove old API rewrites.

---

### Phase 5: Cleanup

#### [DELETE] `main/ui/` folder

Remove the entire `ui/` subdirectory after migration.

#### [DELETE] `main/api/` folder

Remove old Vercel API functions after converting to Next.js routes.

---

## Verification Plan

### Build Verification

```bash
pnpm install
pnpm build
```

### Local Dev Server

```bash
pnpm dev
# Verify: http://localhost:3000 shows dashboard
# Verify: http://localhost:3000/api/changelog returns JSON
```

### API Route Testing

- `GET /api/changelog` - should return changelog data or "no changelog available"
- `GET /api/changelog/tech` - domain-specific route
- `POST /api/auth/register` - create API key
- `GET /api/auth/validate` - validate API key
