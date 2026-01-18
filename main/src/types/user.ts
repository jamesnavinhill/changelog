import { z } from 'zod/v4';
import { DomainSchema, TierSchema } from './changelog';

/**
 * User tier levels for rate limiting and features
 */
export const UserTierSchema = z.enum(['free', 'pro', 'enterprise']);
export type UserTier = z.infer<typeof UserTierSchema>;

/**
 * User preferences for personalized changelog delivery
 */
export const UserPreferencesSchema = z.object({
    domains: z.array(DomainSchema),          // Preferred domains (empty = all)
    minQuality: z.number().int().min(0).max(100).default(50),
    defaultTier: TierSchema.default('tier1'),
});
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

/**
 * Usage quota tracking for rate limiting
 */
export const UsageQuotaSchema = z.object({
    requestsToday: z.number().int().nonnegative(),
    requestsThisMonth: z.number().int().nonnegative(),
    lastDailyReset: z.string(),              // ISO date
    lastMonthlyReset: z.string(),            // ISO date
});
export type UsageQuota = z.infer<typeof UsageQuotaSchema>;

/**
 * User account with API key and preferences
 */
export const UserSchema = z.object({
    id: z.string(),                          // usr_xxx format
    apiKeyHash: z.string(),                  // SHA-256 hash of API key
    apiKeyPrefix: z.string(),                // First 8 chars for display (cl_xxx...)
    tier: UserTierSchema,
    createdAt: z.iso.datetime(),
    preferences: UserPreferencesSchema,
    quota: UsageQuotaSchema,
});
export type User = z.infer<typeof UserSchema>;

/**
 * Rate limits by tier
 */
export const TIER_RATE_LIMITS: Record<UserTier, { daily: number; monthly: number }> = {
    free: { daily: 100, monthly: 1000 },
    pro: { daily: 1000, monthly: 25000 },
    enterprise: { daily: Infinity, monthly: Infinity },
} as const;

/**
 * Users storage schema
 */
export const UsersStorageSchema = z.object({
    users: z.array(UserSchema),
});
export type UsersStorage = z.infer<typeof UsersStorageSchema>;
