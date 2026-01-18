import { NextRequest, NextResponse } from 'next/server';
import { validateApiKey, checkRateLimit } from '@/middleware/auth';
import { TIER_RATE_LIMITS } from '@/types/user';

/**
 * GET /api/auth/validate
 * 
 * Validate an API key and return user info + quota status.
 * Requires Authorization: Bearer <api_key> header.
 */

export async function GET(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await validateApiKey(request);

        if (!user) {
            return NextResponse.json({
                valid: false,
                error: 'Invalid or missing API key',
                message: 'Provide a valid API key in the Authorization header: Bearer <api_key>',
            }, { status: 401 });
        }

        const rateLimit = await checkRateLimit(user);
        const limits = TIER_RATE_LIMITS[user.tier];

        return NextResponse.json({
            valid: true,
            user: {
                id: user.id,
                tier: user.tier,
                apiKeyPrefix: user.apiKeyPrefix,
                createdAt: user.createdAt,
            },
            preferences: user.preferences,
            quota: {
                requestsToday: user.quota.requestsToday,
                requestsThisMonth: user.quota.requestsThisMonth,
                dailyLimit: limits.daily,
                monthlyLimit: limits.monthly,
                remainingToday: rateLimit.remaining,
            },
        }, { status: 200 });

    } catch (error) {
        console.error('[api/auth/validate] Error:', error);
        return NextResponse.json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error',
        }, { status: 500 });
    }
}
