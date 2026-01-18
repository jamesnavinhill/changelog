import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { nanoid } from 'nanoid';
import {
    type User,
    type UserPreferences,
    type UsersStorage,
    type UserTier,
    TIER_RATE_LIMITS,
} from '../types/index';

/**
 * Generic request type that works with both VercelRequest and NextRequest
 */
interface GenericRequest {
    headers: {
        get?(name: string): string | null;
        authorization?: string;
    };
}

const DATA_DIR = join(process.cwd(), 'data');
const USERS_FILE = join(DATA_DIR, 'users.json');

/**
 * Hash an API key using SHA-256
 */
export function hashApiKey(apiKey: string): string {
    return createHash('sha256').update(apiKey).digest('hex');
}

/**
 * Generate a new API key with cl_ prefix
 */
export function generateApiKey(): string {
    return `cl_${nanoid(32)}`;
}

/**
 * Generate a user ID with usr_ prefix
 */
export function generateUserId(): string {
    return `usr_${nanoid(16)}`;
}

/**
 * Get prefix of API key for display
 */
export function getApiKeyPrefix(apiKey: string): string {
    return apiKey.substring(0, 11) + '...';
}

/**
 * Load users from storage
 */
async function loadUsers(): Promise<UsersStorage> {
    try {
        const content = await readFile(USERS_FILE, 'utf-8');
        return JSON.parse(content) as UsersStorage;
    } catch {
        return { users: [] };
    }
}

/**
 * Save users to storage
 */
async function saveUsers(storage: UsersStorage): Promise<void> {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(USERS_FILE, JSON.stringify(storage, null, 2));
}

/**
 * Find user by API key hash
 */
export async function findUserByApiKey(apiKey: string): Promise<User | null> {
    const hash = hashApiKey(apiKey);
    const storage = await loadUsers();
    return storage.users.find(u => u.apiKeyHash === hash) ?? null;
}

/**
 * Create a new user
 */
export async function createUser(tier: UserTier = 'free'): Promise<{ user: User; apiKey: string }> {
    const apiKey = generateApiKey();
    const now = new Date().toISOString();
    const today = now.split('T')[0]!;

    const user: User = {
        id: generateUserId(),
        apiKeyHash: hashApiKey(apiKey),
        apiKeyPrefix: getApiKeyPrefix(apiKey),
        tier,
        createdAt: now,
        preferences: {
            domains: [],
            minQuality: 50,
            defaultTier: 'tier1',
        },
        quota: {
            requestsToday: 0,
            requestsThisMonth: 0,
            lastDailyReset: today,
            lastMonthlyReset: today.substring(0, 7), // YYYY-MM
        },
    };

    const storage = await loadUsers();
    storage.users.push(user);
    await saveUsers(storage);

    return { user, apiKey };
}

/**
 * Update user preferences
 */
export async function updateUserPreferences(
    userId: string,
    preferences: {
        domains?: UserPreferences['domains'] | undefined;
        minQuality?: UserPreferences['minQuality'] | undefined;
        defaultTier?: UserPreferences['defaultTier'] | undefined;
    }
): Promise<User | null> {
    const storage = await loadUsers();
    const userIndex = storage.users.findIndex(u => u.id === userId);

    if (userIndex === -1) return null;

    // Only update defined properties
    const currentPrefs = storage.users[userIndex]!.preferences;
    const newPrefs: UserPreferences = {
        domains: preferences.domains !== undefined ? preferences.domains : currentPrefs.domains,
        minQuality: preferences.minQuality !== undefined ? preferences.minQuality : currentPrefs.minQuality,
        defaultTier: preferences.defaultTier !== undefined ? preferences.defaultTier : currentPrefs.defaultTier,
    };

    storage.users[userIndex] = {
        ...storage.users[userIndex]!,
        preferences: newPrefs,
    };

    await saveUsers(storage);
    return storage.users[userIndex]!;
}

/**
 * Extract API key from request Authorization header
 * Works with both NextRequest (headers.get) and VercelRequest (headers.authorization)
 */
export function extractApiKey(req: GenericRequest): string | null {
    // NextRequest uses headers.get(), VercelRequest uses headers.authorization
    const authHeader = req.headers.get
        ? req.headers.get('authorization')
        : req.headers.authorization;

    if (!authHeader) return null;

    if (authHeader.startsWith('Bearer ')) {
        return authHeader.substring(7);
    }

    return null;
}

/**
 * Validate API key from request
 */
export async function validateApiKey(req: GenericRequest): Promise<User | null> {
    const apiKey = extractApiKey(req);
    if (!apiKey) return null;

    return findUserByApiKey(apiKey);
}

/**
 * Check if user is within rate limits
 */
export async function checkRateLimit(user: User): Promise<{ allowed: boolean; remaining: number }> {
    const limits = TIER_RATE_LIMITS[user.tier];
    const remaining = limits.daily - user.quota.requestsToday;

    return {
        allowed: user.quota.requestsToday < limits.daily,
        remaining: Math.max(0, remaining),
    };
}

/**
 * Increment user's request count
 */
export async function incrementUsage(userId: string): Promise<void> {
    const storage = await loadUsers();
    const user = storage.users.find(u => u.id === userId);

    if (!user) return;

    const now = new Date().toISOString();
    const today = now.split('T')[0]!;
    const thisMonth = today.substring(0, 7);

    // Reset daily counter if new day
    if (user.quota.lastDailyReset !== today) {
        user.quota.requestsToday = 0;
        user.quota.lastDailyReset = today;
    }

    // Reset monthly counter if new month
    if (user.quota.lastMonthlyReset !== thisMonth) {
        user.quota.requestsThisMonth = 0;
        user.quota.lastMonthlyReset = thisMonth;
    }

    user.quota.requestsToday++;
    user.quota.requestsThisMonth++;

    await saveUsers(storage);
}

/**
 * Check if request is from admin (via ADMIN_API_KEY env var)
 */
export function isAdminRequest(req: GenericRequest): boolean {
    const apiKey = extractApiKey(req);
    const adminKey = process.env.ADMIN_API_KEY;

    if (!apiKey || !adminKey) return false;
    return apiKey === adminKey;
}
