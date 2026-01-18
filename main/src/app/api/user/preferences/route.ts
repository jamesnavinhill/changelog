import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod/v4';
import { validateApiKey, updateUserPreferences } from '@/middleware/auth';
import { DomainSchema, TierSchema } from '@/types/changelog';

/**
 * GET/PUT /api/user/preferences
 * 
 * Get or update user preferences.
 * Requires Authorization: Bearer <api_key> header.
 */

const PreferencesBodySchema = z.object({
    domains: z.array(DomainSchema).optional(),
    minQuality: z.number().int().min(0).max(100).optional(),
    defaultTier: TierSchema.optional(),
});

export async function GET(request: NextRequest): Promise<NextResponse> {
    // Validate auth
    const user = await validateApiKey(request);
    if (!user) {
        return NextResponse.json({
            error: 'Unauthorized',
            message: 'Provide a valid API key in the Authorization header',
        }, { status: 401 });
    }

    return NextResponse.json({
        preferences: user.preferences,
    }, { status: 200 });
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
    // Validate auth
    const user = await validateApiKey(request);
    if (!user) {
        return NextResponse.json({
            error: 'Unauthorized',
            message: 'Provide a valid API key in the Authorization header',
        }, { status: 401 });
    }

    try {
        const body = await request.json();
        const bodyParse = PreferencesBodySchema.safeParse(body);
        if (!bodyParse.success) {
            return NextResponse.json({
                error: 'Invalid request body',
                details: bodyParse.error.issues,
            }, { status: 400 });
        }

        const updated = await updateUserPreferences(user.id, bodyParse.data);
        if (!updated) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({
            success: true,
            preferences: updated.preferences,
        }, { status: 200 });

    } catch (error) {
        console.error('[api/user/preferences] Error:', error);
        return NextResponse.json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error',
        }, { status: 500 });
    }
}
