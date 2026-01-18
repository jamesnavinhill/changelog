import { NextResponse } from 'next/server';

export async function GET() {
    try {
        // Safely expose only non-sensitive config
        const systemConfig = {
            dedupeThreshold: 0.85, // Default hardcoded in pipeline currently, should move to centralized config
            tierLimits: {
                tier1: 4000,
                tier2: 16000,
                full: 'Unlimited'
            },
            environment: {
                DATA_DIR: './data',
                NODE_ENV: process.env.NODE_ENV,
                // Do NOT expose API Keys
                GEMINI_CONFIGURED: !!process.env.GEMINI_API_KEY,
            }
        };

        return NextResponse.json(systemConfig);

    } catch (error) {
        console.error('[api/config/system] Error:', error);
        return NextResponse.json({
            error: 'Internal server error'
        }, { status: 500 });
    }
}
