import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod/v4';
import { createUser } from '@/middleware/auth';

/**
 * POST /api/auth/register
 * 
 * Register a new user and return their API key.
 * The API key is only returned once and should be stored securely.
 */

const RegisterBodySchema = z.object({
    email: z.email().optional(),  // Optional, for future account recovery
}).optional();

export async function POST(request: NextRequest): Promise<NextResponse> {
    try {
        // Validate body (optional email)
        const body = await request.json().catch(() => undefined);
        const bodyParse = RegisterBodySchema.safeParse(body);
        if (!bodyParse.success) {
            return NextResponse.json({
                error: 'Invalid request body',
                details: bodyParse.error.issues,
            }, { status: 400 });
        }

        // Create new user
        const { user, apiKey } = await createUser('free');

        // Return the API key (only shown once!)
        return NextResponse.json({
            success: true,
            message: 'API key created. Save this key securely - it will not be shown again.',
            apiKey,
            tier: user.tier,
            userId: user.id,
            quota: {
                dailyLimit: 100,
                monthlyLimit: 1000,
            },
        }, { status: 201 });

    } catch (error) {
        console.error('[api/auth/register] Error:', error);
        return NextResponse.json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error',
        }, { status: 500 });
    }
}
