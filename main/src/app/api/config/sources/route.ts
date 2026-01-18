import { NextResponse } from 'next/server';
import { SOURCES } from '@/config/sources';

export async function GET() {
    try {
        // Convert record to array
        const sourcesList = Object.values(SOURCES).map(source => ({
            ...source,
            // Ensure no sensitive data is leaked if we add secrets later (currently safe)
        }));

        return NextResponse.json({
            sources: sourcesList,
            count: sourcesList.length
        });

    } catch (error) {
        console.error('[api/config/sources] Error:', error);
        return NextResponse.json({
            error: 'Internal server error'
        }, { status: 500 });
    }
}
