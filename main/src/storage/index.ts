import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import type { Changelog, ChangelogEntry } from '../types/index.js';
import { env } from '../config/index.js';

/**
 * Save changelog as JSON
 */
export async function saveJson(
    changelog: Changelog,
    filename: string
): Promise<string> {
    const dataDir = env.DATA_DIR;
    const filePath = join(dataDir, 'changelog', filename);

    await ensureDir(dirname(filePath));
    await writeFile(filePath, JSON.stringify(changelog, null, 2), 'utf-8');

    console.log(`[storage] Saved JSON to ${filePath}`);
    return filePath;
}

/**
 * Save changelog as Markdown
 */
export async function saveMarkdown(
    changelog: Changelog,
    filename: string
): Promise<string> {
    const dataDir = env.DATA_DIR;
    const filePath = join(dataDir, 'changelog', filename);

    await ensureDir(dirname(filePath));

    const markdown = renderMarkdown(changelog);
    await writeFile(filePath, markdown, 'utf-8');

    console.log(`[storage] Saved Markdown to ${filePath}`);
    return filePath;
}

/**
 * Render changelog as Markdown
 */
export function renderMarkdown(changelog: Changelog): string {
    const date = new Date(changelog.generatedAt).toISOString().split('T')[0];

    const lines: string[] = [
        `# Changelog: ${date}`,
        '',
        `> Knowledge updates since LLM training cutoff. Last updated: ${changelog.generatedAt}`,
        '',
        `**Entries**: ${changelog.entries.length} | **Tokens**: ~${changelog.tokenCount}`,
        '',
    ];

    // Group entries by domain
    const byDomain = new Map<string, typeof changelog.entries>();
    for (const entry of changelog.entries) {
        if (!byDomain.has(entry.domain)) {
            byDomain.set(entry.domain, []);
        }
        byDomain.get(entry.domain)!.push(entry);
    }

    // Render each domain
    for (const [domain, entries] of byDomain) {
        lines.push(`## ${capitalize(domain)}`, '');

        // Group by importance
        const major = entries.filter((e) => e.importance === 'major');
        const notable = entries.filter((e) => e.importance === 'notable');
        const brief = entries.filter((e) => e.importance === 'brief');

        if (major.length > 0) {
            lines.push('### Major', '');
            for (const entry of major) {
                lines.push(formatEntry(entry));
            }
            lines.push('');
        }

        if (notable.length > 0) {
            lines.push('### Notable', '');
            for (const entry of notable) {
                lines.push(formatEntry(entry));
            }
            lines.push('');
        }

        if (brief.length > 0) {
            lines.push('### Brief', '');
            for (const entry of brief) {
                lines.push(`- ${entry.title} — [link](${entry.sourceUrl})`);
            }
            lines.push('');
        }

        lines.push('---', '');
    }

    return lines.join('\n');
}

/**
 * Format a single entry
 */
function formatEntry(entry: ChangelogEntry): string {
    const date = new Date(entry.publishedAt).toISOString().split('T')[0];
    return `- **[${entry.category}]** ${entry.title}
  - ${entry.summary}
  - Source: [${entry.sourceName}](${entry.sourceUrl}) | ${date}
`;
}

/**
 * Ensure directory exists
 */
async function ensureDir(dir: string): Promise<void> {
    await mkdir(dir, { recursive: true });
}

/**
 * Capitalize first letter
 */
function capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
}
