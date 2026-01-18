/**
 * Changelog SDK
 * TypeScript client for the Changelog API - LLM knowledge updates
 */

// Main client
export { ChangelogClient } from './client.js';

// Types
export type {
    Changelog,
    ChangelogEntry,
    ChangelogOptions,
    Domain,
    Importance,
    Tier,
} from './types.js';

export { ChangelogError } from './types.js';
