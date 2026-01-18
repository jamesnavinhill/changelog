# Next.js Root Migration

## Phase 1: Move Next.js Config Files

- [ ] Copy `next.config.ts` (simplified)
- [ ] Copy `postcss.config.mjs`
- [ ] Copy `eslint.config.mjs`
- [ ] Copy `components.json`
- [ ] Copy `next-env.d.ts`

## Phase 2: Move UI Source Files

- [ ] Move `ui/src/app/*` → `src/app/`
- [ ] Move `ui/src/components/*` → `src/components/`
- [ ] Move `ui/src/lib/*` → `src/lib/`
- [ ] Move `ui/public/*` → `public/`

## Phase 3: Convert API Functions to Next.js Routes

- [ ] Convert `api/changelog.ts` → `src/app/api/changelog/route.ts`
- [ ] Convert `api/changelog/[domain].ts` → `src/app/api/changelog/[domain]/route.ts`
- [ ] Convert `api/analytics.ts` → `src/app/api/analytics/route.ts`
- [ ] Convert `api/auth/register.ts` → `src/app/api/auth/register/route.ts`
- [ ] Convert `api/auth/validate.ts` → `src/app/api/auth/validate/route.ts`
- [ ] Convert `api/user/preferences.ts` → `src/app/api/user/preferences/route.ts`

## Phase 4: Update Configuration

- [ ] Merge `package.json` dependencies
- [ ] Update `tsconfig.json` for Next.js
- [ ] Update `vercel.json` for Next.js framework

## Phase 5: Cleanup

- [ ] Delete `ui/` folder
- [ ] Delete old `api/` folder
- [ ] Install dependencies
- [ ] Build and verify
