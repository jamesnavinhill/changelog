import 'dotenv/config';
import { EnvConfigSchema, type EnvConfig } from '../types/index.js';

/**
 * Validated environment configuration
 * Throws on startup if required env vars are missing
 */
function loadEnvConfig(): EnvConfig {
    const result = EnvConfigSchema.safeParse(process.env);

    if (!result.success) {
        const errors = result.error.issues
            .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
            .join('\n');
        throw new Error(`Environment configuration error:\n${errors}`);
    }

    return result.data;
}

export const env = loadEnvConfig();
