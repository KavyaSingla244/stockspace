import { getDoc, setDoc } from 'firebase/firestore';
import { validateForecast, getForecastForProduct } from './forecastUtils';
import { generateJsonText } from './gemini';

jest.mock('../firebase');
jest.mock('./gemini', () => ({
  ...jest.requireActual('./gemini'),
  generateJsonText: jest.fn(),
}));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(), query: jest.fn(), where: jest.fn(), orderBy: jest.fn(),
  getDocs: jest.fn(), doc: jest.fn(), getDoc: jest.fn(), setDoc: jest.fn(),
  Timestamp: { now: jest.fn(), fromDate: jest.fn() },
}));

const good = {
  avgDailyConsumption: 2.5, daysUntilStockout: 8.7, recommendedOrderQty: 74.6,
  confidence: 'medium', reason: 'Steady sales.',
};
const product = { id: 'p1', name: 'Pen', group: 'Stationery', stock: 20, minStock: 5 };
const history = { p1: [1, 2, 3].map(i => ({ date: `2026-01-0${i}`, qty: 2, type: 'sale' })) };

function geminiReturns(text) {
  generateJsonText.mockResolvedValue(text);
}

beforeEach(() => {
  jest.resetAllMocks();
  getDoc.mockResolvedValue({ exists: () => false });
  setDoc.mockResolvedValue(undefined);
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('validateForecast', () => {
  test('normalises a valid forecast', () => {
    expect(validateForecast(good)).toEqual({
      avgDailyConsumption: 2.5, daysUntilStockout: 8, recommendedOrderQty: 75,
      confidence: 'medium', reason: 'Steady sales.',
    });
  });

  test.each([
    ['missing number', { ...good, daysUntilStockout: undefined }],
    ['string number', { ...good, recommendedOrderQty: '10' }],
    ['negative', { ...good, avgDailyConsumption: -1 }],
    ['bad confidence', { ...good, confidence: 'very high' }],
    ['not an object', null],
  ])('rejects %s', (_label, input) => {
    expect(() => validateForecast(input)).toThrow();
  });
});

describe('getForecastForProduct', () => {
  test('parses fenced JSON and caches the validated result', async () => {
    geminiReturns('```json\n' + JSON.stringify(good) + '\n```');
    const r = await getForecastForProduct(product, history, 'org1');
    expect(r).toMatchObject({ daysUntilStockout: 8, fromCache: false });
    expect(setDoc).toHaveBeenCalledTimes(1);
  });

  test('AI Logic errors (e.g. quota, App Check) fall back without caching', async () => {
    generateJsonText.mockRejectedValue(new Error('AI/fetch-error: 429'));
    const r = await getForecastForProduct(product, history, 'org1');
    expect(r.daysUntilStockout).toBeNull();
    expect(setDoc).not.toHaveBeenCalled();
  });

  test('malformed model output is not cached', async () => {
    geminiReturns('{"avgDailyConsumption":"lots"}');
    const r = await getForecastForProduct(product, history, 'org1');
    expect(r.daysUntilStockout).toBeNull();
    expect(setDoc).not.toHaveBeenCalled();
  });

  test('skips the model entirely with fewer than 3 data points', async () => {
    const r = await getForecastForProduct(product, { p1: [] }, 'org1');
    expect(r.confidence).toBe('low');
    expect(generateJsonText).not.toHaveBeenCalled();
  });
});
