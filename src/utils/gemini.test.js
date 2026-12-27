import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { generateJsonText, parseJsonObject, GEMINI_MODEL, thinkingConfigFor } from './gemini';

jest.mock('../firebase');
jest.mock('firebase/ai', () => ({
  getAI: jest.fn(),
  getGenerativeModel: jest.fn(),
  GoogleAIBackend: jest.fn(),
  ThinkingLevel: { MINIMAL: 'MINIMAL', LOW: 'LOW', MEDIUM: 'MEDIUM', HIGH: 'HIGH' },
}));

test('defaults to a model open to new projects (gemini-2.5-flash is not)', () => {
  expect(GEMINI_MODEL).toBe('gemini-3.5-flash-lite');
});

test('uses a thinking budget for Gemini 2.5 and a thinking level for newer models', () => {
  expect(thinkingConfigFor('gemini-2.5-flash')).toEqual({ thinkingBudget: 0 });
  expect(thinkingConfigFor('gemini-3.5-flash-lite')).toEqual({ thinkingLevel: 'LOW' });
});

describe('generateJsonText', () => {
  test('calls Gemini through Firebase AI Logic in JSON mode, with no API key', async () => {
    const generateContent = jest.fn().mockResolvedValue({ response: { text: () => '{"ok":true}' } });
    getAI.mockReturnValue({ ai: true });
    getGenerativeModel.mockReturnValue({ generateContent });

    await expect(generateJsonText('hello', { maxOutputTokens: 300 })).resolves.toBe('{"ok":true}');

    expect(GoogleAIBackend).toHaveBeenCalled();          // Gemini Developer API via Firebase
    expect(getGenerativeModel).toHaveBeenCalledWith({ ai: true }, {
      model: GEMINI_MODEL,
      generationConfig: expect.objectContaining({
        maxOutputTokens: 2048,            // headroom for thinking tokens
        temperature: 0,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: 'LOW' },
      }),
    });
    expect(generateContent).toHaveBeenCalledWith('hello');
    expect(JSON.stringify(getGenerativeModel.mock.calls)).not.toMatch(/key/i);
  });
});

describe('parseJsonObject', () => {
  test('parses a plain JSON reply, including nested objects', () => {
    expect(parseJsonObject('{"plan":[{"tool":"parse_filters"}]}')).toEqual({ plan: [{ tool: 'parse_filters' }] });
  });

  test('extracts JSON from markdown fences or surrounding prose', () => {
    expect(parseJsonObject('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseJsonObject('Sure! {"a":{"b":2}} Hope that helps')).toEqual({ a: { b: 2 } });
  });

  test('falls back to the first parseable object', () => {
    expect(parseJsonObject('{"a":1} and also {"b":2}')).toEqual({ a: 1 });
  });

  test('rejects replies with no JSON object', () => {
    expect(() => parseJsonObject('no json here')).toThrow('No JSON object');
    expect(() => parseJsonObject('[1,2,3]')).toThrow('No JSON object');
    expect(() => parseJsonObject(undefined)).toThrow('No JSON object');
  });
});
