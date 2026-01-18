# Phase 4: Product Features Implementation Plan

> Adding user accounts, domain endpoints, analytics, and paid tiers to the Changelog API.

---

## Overview

Phase 4 transforms Changelog from a simple API into a production-ready product with:

1. **API Key Authentication** — Simple key-based auth for tracking and personalization
2. **Domain-Specific Endpoints** — Dedicated routes for each knowledge domain
3. **Usage Analytics** — Track API usage patterns for insights
4. **Paid Tiers** — Rate limiting and quotas for monetization

**Stack Additions**: Nanoid (key generation), existing Zod (validation), JSON file storage (simple, no DB required)

---

## User Review Required

> [!IMPORTANT]
> **Storage Decision**: This plan uses JSON file storage for simplicity. For production scale, consider upgrading to a database (Vercel KV, Supabase, etc.).

> [!NOTE]
> **No External Auth**: Using simple API keys instead of OAuth. Keys are generated server-side and returned to the user once.

---

## Proposed Changes

### Core Types

#### [NEW] [types/user.ts](file:///d:/changelog/main/src/types/user.ts)

User and API key schemas:

```typescript
export interface User {
  id: string;
  apiKey: string;           // Hashed key for lookups
  apiKeyPrefix: string;     // First 8 chars for display (e.g., "cl_abc123...")
  tier: 'free' | 'pro' | 'enterprise';
  createdAt: string;
  preferences: UserPreferences;
}

export interface UserPreferences {
  domains: Domain[];        // Preferred domains (empty = all)
  minQuality: number;       // Default quality threshold
  defaultTier: Tier;        // Default output tier
}

export interface UsageQuota {
  requestsToday: number;
  requestsThisMonth: number;
  lastReset: string;
}
```

#### [NEW] [types/analytics.ts](file:///d:/changelog/main/src/types/analytics.ts)

Analytics event schemas:

```typescript
export interface UsageEvent {
  id: string;
  userId: string | null;    // null for anonymous
  endpoint: string;
  domain: Domain | null;
  tier: Tier | null;
  timestamp: string;
  responseTimeMs: number;
}

export interface ApiStats {
  totalRequests: number;
  requestsByDomain: Record<Domain, number>;
  requestsByTier: Record<Tier, number>;
  averageResponseTime: number;
  uniqueUsers: number;
}
```

---

### API Endpoints

#### [NEW] [api/auth/register.ts](file:///d:/changelog/main/api/auth/register.ts)

Generate new API key:

```typescript
// POST /api/auth/register
// Body: { email?: string }
// Returns: { apiKey: "cl_xxx...", tier: "free" }
```

- Generates unique API key with `cl_` prefix
- Stores hashed key in users.json
- Returns unhashed key (only shown once)

---

#### [NEW] [api/auth/validate.ts](file:///d:/changelog/main/api/auth/validate.ts)

Validate API key:

```typescript
// GET /api/auth/validate
// Header: Authorization: Bearer cl_xxx...
// Returns: { valid: true, tier: "free", quota: {...} }
```

---

#### [NEW] [api/user/preferences.ts](file:///d:/changelog/main/api/user/preferences.ts)

User preferences CRUD:

```typescript
// GET/PUT /api/user/preferences
// Header: Authorization: Bearer cl_xxx...
// Body (PUT): { domains: ["tech"], minQuality: 70 }
```

---

#### [NEW] [api/changelog/[domain].ts](file:///d:/changelog/main/api/changelog/[domain].ts)

Domain-specific endpoints:

```typescript
// GET /api/changelog/tech
// GET /api/changelog/business
// GET /api/changelog/science
// GET /api/changelog/health
// GET /api/changelog/politics
```

- Uses dynamic route parameter
- Pre-filters to specific domain
- Can use higher token limits for focused content

---

#### [NEW] [api/analytics.ts](file:///d:/changelog/main/api/analytics.ts)

Usage analytics (admin only):

```typescript
// GET /api/analytics?period=day|week|month
// Header: Authorization: Bearer <admin_key>
// Returns: ApiStats
```

---

### Middleware

#### [NEW] [src/middleware/auth.ts](file:///d:/changelog/main/src/middleware/auth.ts)

Authentication middleware:

```typescript
export async function validateApiKey(req: VercelRequest): Promise<User | null>
export function requireAuth(handler: Handler): Handler
export function optionalAuth(handler: Handler): Handler
```

---

#### [NEW] [src/middleware/rateLimit.ts](file:///d:/changelog/main/src/middleware/rateLimit.ts)

Rate limiting by tier:

```typescript
const TIER_LIMITS = {
  free: { requestsPerDay: 100, requestsPerMonth: 1000 },
  pro: { requestsPerDay: 1000, requestsPerMonth: 25000 },
  enterprise: { requestsPerDay: Infinity, requestsPerMonth: Infinity }
};

export async function checkRateLimit(userId: string, tier: Tier): Promise<boolean>
export async function incrementUsage(userId: string): Promise<void>
```

---

#### [NEW] [src/middleware/analytics.ts](file:///d:/changelog/main/src/middleware/analytics.ts)

Analytics tracking middleware:

```typescript
export async function trackRequest(event: UsageEvent): Promise<void>
export async function getStats(period: 'day' | 'week' | 'month'): Promise<ApiStats>
```

---

### Storage

#### [NEW] [data/users.json](file:///d:/changelog/main/data/users.json)

User storage (hashed keys):

```json
{
  "users": [
    {
      "id": "usr_abc123",
      "apiKeyHash": "sha256:...",
      "apiKeyPrefix": "cl_abc123",
      "tier": "free",
      "createdAt": "2026-01-07T00:00:00Z",
      "preferences": { "domains": [], "minQuality": 50, "defaultTier": "tier1" }
    }
  ]
}
```

#### [NEW] [data/usage.json](file:///d:/changelog/main/data/usage.json)

Daily usage counters:

```json
{
  "2026-01-07": {
    "usr_abc123": { "requests": 45 }
  }
}
```

#### [NEW] [data/analytics.json](file:///d:/changelog/main/data/analytics.json)

Analytics events (rotating, last 30 days):

```json
{
  "events": [
    { "id": "evt_xxx", "userId": "usr_abc123", "endpoint": "/api/changelog", "timestamp": "..." }
  ]
}
```

---

### Modifications

#### [MODIFY] [changelog.ts](file:///d:/changelog/main/api/changelog.ts)

Add optional authentication and personalization:

1. Import auth middleware
2. Check for API key (optional)
3. Apply user preferences if authenticated
4. Track usage event

```diff
+import { optionalAuth, validateApiKey } from '../src/middleware/auth';
+import { trackRequest } from '../src/middleware/analytics';
+import { checkRateLimit } from '../src/middleware/rateLimit';

 export default async function handler(req, res) {
+  const user = await validateApiKey(req);
+  
+  if (user) {
+    const allowed = await checkRateLimit(user.id, user.tier);
+    if (!allowed) {
+      return res.status(429).json({ error: 'Rate limit exceeded' });
+    }
+  }
   
   // ... existing logic ...
   
+  await trackRequest({ userId: user?.id, endpoint: '/api/changelog', ... });
   return res.json(result);
 }
```

#### [MODIFY] [vercel.json](file:///d:/changelog/main/vercel.json)

Add new routes and CORS for auth headers:

```diff
 "headers": [
   {
     "source": "/api/(.*)",
     "headers": [
       { "key": "Access-Control-Allow-Headers", 
-        "value": "Content-Type" }
+        "value": "Content-Type, Authorization" }
     ]
   }
 ]
```

---

## Verification Plan

### Automated Tests

Create new test file with vitest:

```bash
cd d:\changelog\main
pnpm test
```

#### Test: Auth Registration

```bash
# Register new user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'
# Expect: { "apiKey": "cl_...", "tier": "free" }
```

#### Test: Auth Validation

```bash
# Validate key (use key from registration)
curl http://localhost:3000/api/auth/validate \
  -H "Authorization: Bearer cl_xxx..."
# Expect: { "valid": true, "tier": "free", "quota": {...} }
```

#### Test: Rate Limiting

```bash
# Run 101+ requests with free tier key
for i in {1..105}; do
  curl -s http://localhost:3000/api/changelog \
    -H "Authorization: Bearer cl_xxx..."
done
# Expect: 429 after 100 requests
```

#### Test: Domain Endpoints

```bash
# Test each domain endpoint
curl http://localhost:3000/api/changelog/tech
curl http://localhost:3000/api/changelog/science
# Expect: Only entries from that domain
```

### Manual Verification

1. **User Flow Test**:
   - Register → Get API key
   - Make requests → Check quota decrements
   - Set preferences → Verify personalized results

2. **Analytics Dashboard**:
   - Make various requests
   - Check `/api/analytics` shows correct counts

3. **Tier Limits**:
   - Test free tier limit (100/day)
   - Verify enterprise has no limits

---

## Dependencies

No new dependencies needed. Using:

- `nanoid` (existing) — for ID generation
- `zod` (existing) — for validation
- Node.js `crypto` — for key hashing

---

## Open Questions

> [!IMPORTANT]
> **Admin Key**: How should we handle admin authentication for `/api/analytics`? Options:
>
> 1. Environment variable `ADMIN_API_KEY`
> 2. Special tier "admin" in user records
> 3. Separate admin auth system

> [!NOTE]
> **Email Requirement**: Should registration require email for recovery, or keep it fully anonymous?
