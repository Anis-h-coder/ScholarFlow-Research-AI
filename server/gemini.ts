import { GoogleGenAI } from '@google/genai';

let aiInstance: GoogleGenAI | null = null;

export function getGeminiAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiInstance;
}

export function isGeminiConnected(): boolean {
  return getGeminiAI() !== null;
}

export interface GenerateOptions {
  contents: string;
  systemInstruction?: string;
  temperature?: number;
  responseMimeType?: string;
}

export interface GenerateResult {
  text: string;
  modelUsed: string;
}

// Candidate models allowed by system guidelines without requiring paid tier.
// Ordered so that if a model hits high-demand (503), it smoothly cascades to the next available engine.
const CANDIDATE_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest',
];

// Track temporary cooldowns for models experiencing 503 spikes
const modelCooldowns: Record<string, number> = {};

/**
 * Robust content generation that automatically retries and falls back across
 * candidate models if a temporary 503 high-demand spike or 429 occurs.
 */
export async function generateWithModelFallback(
  options: GenerateOptions
): Promise<GenerateResult | null> {
  const ai = getGeminiAI();
  if (!ai) {
    return null;
  }

  const now = Date.now();

  // Sort candidate models: those not on cooldown first
  const sortedModels = [...CANDIDATE_MODELS].sort((a, b) => {
    const aCooldown = modelCooldowns[a] && modelCooldowns[a] > now ? 1 : 0;
    const bCooldown = modelCooldowns[b] && modelCooldowns[b] > now ? 1 : 0;
    return aCooldown - bCooldown;
  });

  let lastError: any = null;

  for (const model of sortedModels) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const config: Record<string, any> = {};
        if (options.systemInstruction) {
          config.systemInstruction = options.systemInstruction;
        }
        if (typeof options.temperature === 'number') {
          config.temperature = options.temperature;
        }
        if (options.responseMimeType) {
          config.responseMimeType = options.responseMimeType;
        }

        const response = await ai.models.generateContent({
          model,
          contents: options.contents,
          config: Object.keys(config).length > 0 ? config : undefined,
        });

        if (response && response.text) {
          // Clear cooldown if it succeeded
          delete modelCooldowns[model];
          return {
            text: response.text,
            modelUsed: model,
          };
        }
      } catch (err: any) {
        lastError = err;
        const errMsg = err?.message || String(err);
        const isTransientError =
          errMsg.includes('503') ||
          errMsg.includes('UNAVAILABLE') ||
          errMsg.includes('high demand') ||
          errMsg.includes('429') ||
          errMsg.includes('RESOURCE_EXHAUSTED') ||
          errMsg.includes('500') ||
          err?.status === 503 ||
          err?.status === 429;

        if (isTransientError) {
          // Put model on a 45-second cooldown
          modelCooldowns[model] = Date.now() + 45_000;
          console.info(`[Gemini] Model ${model} is experiencing temporary high demand; switching to alternative model.`);

          if (attempt === 1) {
            // Brief pause before trying next candidate
            await new Promise((r) => setTimeout(r, 600));
          }
          // Break to next candidate model immediately
          break;
        } else {
          // If non-transient, don't retry same model
          break;
        }
      }
    }
  }

  console.warn('[Gemini] All fallback models were unavailable:', lastError?.message || lastError);
  return null;
}
