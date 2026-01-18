import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod/v4';
import { isAdminRequest } from '@/middleware/auth';
import { getStats } from '@/middleware/analytics';

/**
 * GET /api/analytics
 * 
 * Get API usage analytics (admin only).
 * Requires Authorization: Bearer <ADMIN_API_KEY> header.
 * 
 * Query parameters:
 * - period: 'day' | 'week' | 'month' (default: 'day')
 */

const QuerySchema = z.object({
    period: z.enum(['day', 'week', 'month']).default('day'),
});

export async function GET(request: NextRequest): Promise<NextResponse> {
    // Admin-only endpoint
    if (!isAdminRequest(request)) {
        return NextResponse.json({
            error: 'Forbidden',
            message: 'This endpoint requires admin authentication.',
        }, { status: 403 });
    }

    try {
        const { searchParams } = new URL(request.url);
        const queryObject = Object.fromEntries(searchParams.entries());

        const queryParse = QuerySchema.safeParse(queryObject);
        if (!queryParse.success) {
            return NextResponse.json({
                error: 'Invalid query parameters',
                details: queryParse.error.issues,
            }, { status: 400 });
        }

        const stats = await getStats(queryParse.data.period);

        return NextResponse.json({
            success: true,
            stats,
        }, { status: 200 });

    } catch (error) {
        console.error('[api/analytics] Error:', error);
        return NextResponse.json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error',
        }, { status: 500 });
    }
}
