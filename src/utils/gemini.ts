import { getAI, getGenerativeModel, GoogleAIBackend, ThinkingLevel, type AI, type ThinkingConfig } from 'firebase/ai';
import { app } from '../firebase';

// All Gemini calls go through Firebase AI Logic. The browser never holds a
// Gemini API key: requests go to Firebase's proxy, which adds the key held in
// the Firebase project, and (once enforced) only accepts requests carrying a
// valid App Check token from this app. See firebase.js for App Check.

// Google retires model versions (gemini-2.5-flash is closed to new projects),
// so the model can be changed in .env without a code change.
export const GEMINI_MODEL = import.meta.env.REACT_APP_GEMINI_MODEL || 'gemini-3.5-flash-lite';

// Gemini 2.5 models turn thinking off with a token budget of 0; Gemini 3+
// models take a thinking level instead (and reject the budget). LOW is the
// lowest level every Gemini 3 model accepts.
export function thinkingConfigFor(model: string): ThinkingConfig {
  return /^gemini-2\./.test(model)
    ? { thinkingBudget: 0 }
    : { thinkingLevel: ThinkingLevel.LOW };
}

// Thinking tokens count toward maxOutputTokens, so leave headroom: the
// prompts ask for short JSON, and unused headroom costs nothing.
const MIN_OUTPUT_TOKENS = 2048;

let ai: AI | undefined;
function aiInstance() {
  if (!ai) ai = getAI(app, { backend: new GoogleAIBackend() });
  return ai;
}

// Returns the model's raw text for a prompt that asks for JSON. JSON mode
// makes fenced or chatty output much rarer, but callers still parse
// defensively.
export async function generateJsonText(
  prompt: string,
  { maxOutputTokens = 500, temperature = 0 }: { maxOutputTokens?: number; temperature?: number } = {},
): Promise<string> {
  const model = getGenerativeModel(aiInstance(), {
    model: GEMINI_MODEL,
    generationConfig: {
      temperature,
      maxOutputTokens: Math.max(maxOutputTokens, MIN_OUTPUT_TOKENS),
      responseMimeType: 'application/json',
      // Plain extraction tasks need little or no thinking.
      thinkingConfig: thinkingConfigFor(GEMINI_MODEL),
    },
  });
  const result = await model.generateContent(prompt);
  return result.response.text();
}

// Extracts the first JSON object from model text: the whole reply (normal in
// JSON mode), else the outermost {...} (e.g. inside markdown fences), else any
// {...} substring that parses.
export function parseJsonObject(raw: string | null | undefined): Record<string, unknown> {
  const text = (raw || '').trim();
  const candidates = [text];
  const outer = text.match(/\{[\s\S]*\}/);
  if (outer) candidates.push(outer[0]);
  candidates.push(...(text.match(/\{[^{}]*\}/g) || []));
  for (const c of candidates) {
    try {
      const v = JSON.parse(c);
      if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>;
    } catch { /* try the next candidate */ }
  }
  throw new Error(`No JSON object in model response: ${text.slice(0, 100)}`);
}
