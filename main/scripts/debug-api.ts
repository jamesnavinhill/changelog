
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

async function loadAllChangelogs() {
    const dataDir = join(process.cwd(), 'data', 'changelog');
    console.log('Data dir:', dataDir);

    try {
        const files = await readdir(dataDir);
        const jsonFiles = files.filter(f => f.endsWith('.json')).sort().reverse();
        console.log('JSON files:', jsonFiles);

        if (jsonFiles.length === 0) {
            console.log('No JSON files found');
            return null;
        }

        const allEntries = [];

        // Read all files in parallel
        const filePromises = jsonFiles.map(async (file) => {
            try {
                const path = join(dataDir, file);
                console.log('Reading:', path);
                const content = await readFile(path, 'utf-8');
                const parsed = JSON.parse(content);
                console.log(`Parsed ${file}: ${parsed.entries.length} entries`);
                return parsed;
            } catch (err) {
                console.error(`Failed to parse ${file}:`, err);
                return null;
            }
        });

        const results = await Promise.all(filePromises);

        for (const data of results) {
            if (!data) continue;
            allEntries.push(...data.entries);
        }

        console.log('Total aggregated entries (before dedupe):', allEntries.length);

        // Remove ID duplicates (just in case) and sort by date
        const seenIds = new Set();
        const uniqueEntries = allEntries.filter(entry => {
            if (seenIds.has(entry.id)) return false;
            seenIds.add(entry.id);
            return true;
        }).sort((a, b) =>
            new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );

        console.log('Total unique entries:', uniqueEntries.length);
        if (uniqueEntries.length > 0) {
            console.log('Top entry publishedAt:', uniqueEntries[0].publishedAt);
            console.log('Last entry publishedAt:', uniqueEntries[uniqueEntries.length - 1].publishedAt);
        }

    } catch (error) {
        console.error('Error loading changelogs:', error);
    }
}

loadAllChangelogs();
