import { NextResponse } from 'next/server';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

interface ChangelogEntry {
    id: string;
    domain: string;
    importance: string;
    category: string;
    title: string;
    summary: string;
    sourceUrl: string;
    sourceName: string;
    publishedAt: string;
    processedAt: string;
    qualityScore: number;
}

interface Changelog {
    version: string;
    generatedAt: string;
    cutoffStart: string;
    cutoffEnd: string;
    tokenCount: number;
    entries: ChangelogEntry[];
}

export async function GET() {
    const dataDir = join(process.cwd(), 'data', 'changelog');

    try {
        const files = await readdir(dataDir);
        const jsonFiles = files.filter(f => f.endsWith('.json')).sort().reverse();

        if (jsonFiles.length === 0) {
            return NextResponse.json({
                error: 'No changelog data found',
                status: 'error'
            }, { status: 404 });
        }

        const allEntries: ChangelogEntry[] = [];
        let latestMetadata: Partial<Changelog> = {};

        // Read all files
        for (const file of jsonFiles) {
            try {
                const content = await readFile(join(dataDir, file), 'utf-8');
                const data = JSON.parse(content) as Changelog;

                // Use latest file for metadata
                if (Object.keys(latestMetadata).length === 0) {
                    latestMetadata = data;
                }

                allEntries.push(...data.entries);
            } catch (err) {
                console.error(`Failed to parse ${file}:`, err);
            }
        }

        // Deduplicate by ID
        const seenIds = new Set<string>();
        const uniqueEntries = allEntries.filter(entry => {
            if (seenIds.has(entry.id)) return false;
            seenIds.add(entry.id);
            return true;
        });

        // Calculate stats
        const domainCounts: Record<string, number> = {};
        const importanceCounts: Record<string, number> = {};
        let totalQuality = 0;
        const activeSources = new Set<string>();

        uniqueEntries.forEach(entry => {
            domainCounts[entry.domain] = (domainCounts[entry.domain] || 0) + 1;
            importanceCounts[entry.importance] = (importanceCounts[entry.importance] || 0) + 1;
            totalQuality += entry.qualityScore;
            if (entry.sourceName) activeSources.add(entry.sourceName.toLowerCase());
        });

        const avgQuality = uniqueEntries.length > 0
            ? Math.round(totalQuality / uniqueEntries.length)
            : 0;

        const tokenCount = uniqueEntries.reduce((acc, e) =>
            acc + Math.ceil((e.title.length + e.summary.length) / 4), 0
        );

        return NextResponse.json({
            status: 'success',
            generatedAt: latestMetadata.generatedAt || new Date().toISOString(),
            duration: 0,
            entryCount: uniqueEntries.length,
            tokenCount: tokenCount,
            domains: domainCounts,
            importance: importanceCounts,
            activeSources: Array.from(activeSources),
            avgQuality,
            isRealData: true
        });

    } catch (error) {
        console.error('[api/pipeline/latest] Error:', error);
        return NextResponse.json({
            error: 'Internal server error',
            status: 'error',
            message: error instanceof Error ? error.message : 'Unknown error'
        }, { status: 500 });
    }
}
