import { GoogleGenerativeAI, type GenerativeModel } from '@google/generative-ai';
import { env } from '../config/index.js';

let client: GoogleGenerativeAI | null = null;
let model: GenerativeModel | null = null;

/**
 * Get or create the Gemini client instance
 */
export function getGeminiClient(): GoogleGenerativeAI {
    if (!client) {
        client = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    }
    return client;
}

/**
 * Get the generative model for synthesis
 * Uses Gemini 2.0 Flash for cost efficiency
 */
export function getModel(): GenerativeModel {
    if (!model) {
        const gemini = getGeminiClient();
        model = gemini.getGenerativeModel({
            model: 'gemini-2.0-flash',
            generationConfig: {
                temperature: 0.3, // Lower temperature for more factual output
                topP: 0.9,
                maxOutputTokens: 8192,
            },
        });
    }
    return model;
}

/**
 * Estimate token count for text
 * Rough approximation: ~4 chars per token for English
 */
export function estimateTokens(text: string): number {
    return Math.ceil(text.length / 4);
}

/**
 * Generate content with the Gemini model
 */
export async function generateContent(prompt: string): Promise<string> {
    const geminiModel = getModel();
    const result = await geminiModel.generateContent(prompt);
    const response = result.response;
    return response.text();
}
