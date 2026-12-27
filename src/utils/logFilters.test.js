import { getDateThreshold, sortLogs, DATE_PRESETS } from './logFilters';

const DAY = 24 * 60 * 60 * 1000;

describe('getDateThreshold', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-06-15T12:00:00Z')); });
  afterEach(() => vi.useRealTimers());

  test.each([['day', 1], ['week', 7], ['month', 30], ['year', 365]])('%s goes back %i days', (preset, days) => {
    expect(getDateThreshold(preset).getTime()).toBe(Date.now() - days * DAY);
  });

  test('all time and unknown presets have no threshold', () => {
    expect(getDateThreshold('all')).toBeNull();
    expect(getDateThreshold('bogus')).toBeNull();
  });

  test('every preset in the UI is handled', () => {
    for (const { value } of DATE_PRESETS) {
      if (value !== 'all') expect(getDateThreshold(value)).toBeInstanceOf(Date);
    }
  });
});

describe('sortLogs', () => {
  const logs = [
    { id: 'c', delta: -3, userName: 'bob', productGroup: null },
    { id: 'b', delta: 10, userName: 'Alice', productGroup: 'Grains' },
    { id: 'a', delta: 2, userName: 'carol', productGroup: 'beverages' },
  ];
  const ids = rows => rows.map(r => r.id);

  test('time sort keeps newest-first order, or reverses it for ascending', () => {
    expect(sortLogs(logs, 'timestamp', 'desc')).toBe(logs);
    expect(ids(sortLogs(logs, 'timestamp', 'asc'))).toEqual(['a', 'b', 'c']);
  });

  test('numeric columns sort numerically in both directions', () => {
    expect(ids(sortLogs(logs, 'delta', 'asc'))).toEqual(['c', 'a', 'b']);
    expect(ids(sortLogs(logs, 'delta', 'desc'))).toEqual(['b', 'a', 'c']);
  });

  test('text columns ignore case and put blanks first', () => {
    expect(ids(sortLogs(logs, 'userName', 'asc'))).toEqual(['b', 'c', 'a']);
    expect(ids(sortLogs(logs, 'productGroup', 'asc'))).toEqual(['c', 'a', 'b']);
  });

  test('does not mutate the input', () => {
    const copy = [...logs];
    sortLogs(logs, 'delta', 'asc');
    expect(logs).toEqual(copy);
  });
});
