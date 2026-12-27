import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { app } from '../firebase';

// All Gemini calls go through Firebase AI Logic. The browser never holds a
// Gemini API key: requests go to Firebase's proxy, which adds the key held in
// the Firebase project, and (once enforced) only accepts requests carrying a
// valid App Check token from this app. See firebase.js for App Check.

export const GEMINI_MODEL = 'gemini-2.5-flash';

let ai;
function aiInstance() {
  if (!ai) ai = getAI(app, { backend: new GoogleAIBackend() });
  return ai;
}

// Returns the model's raw text for a prompt that asks for JSON. JSON mode
// makes fenced or chatty output much rarer, but callers still parse
// defensively.
export async function generateJsonText(prompt, { maxOutputTokens = 500, temperature = 0 } = {}) {
  const model = getGenerativeModel(aiInstance(), {
    model: GEMINI_MODEL,
    generationConfig: {
      temperature,
      maxOutputTokens,
      responseMimeType: 'application/json',
      // Plain extraction tasks don't need thinking, and thinking tokens would
      // eat into maxOutputTokens.
      thinkingConfig: { thinkingBudget: 0 },
    },
  });
  const result = await model.generateContent(prompt);
  return result.response.text();
}

// Extracts the first JSON object from model text: the whole reply (normal in
// JSON mode), else the outermost {...} (e.g. inside markdown fences), else any
// {...} substring that parses.
export function parseJsonObject(raw) {
  const text = (raw || '').trim();
  const candidates = [text];
  const outer = text.match(/\{[\s\S]*\}/);
  if (outer) candidates.push(outer[0]);
  candidates.push(...(text.match(/\{[^{}]*\}/g) || []));
  for (const c of candidates) {
    try {
      const v = JSON.parse(c);
      if (v && typeof v === 'object' && !Array.isArray(v)) return v;
    } catch { /* try the next candidate */ }
  }
  throw new Error(`No JSON object in model response: ${text.slice(0, 100)}`);
}
