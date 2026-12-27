import { rowsToObjects, objectsToSheet } from './excel';

describe('rowsToObjects', () => {
  test('keys each row by the trimmed header text', () => {
    expect(rowsToObjects([[' name ', 'stock'], ['Pen', 4], ['Ink', 0]]))
      .toEqual([{ name: 'Pen', stock: 4 }, { name: 'Ink', stock: 0 }]);
  });

  test('skips blank rows, empty cells and untitled columns', () => {
    expect(rowsToObjects([['name', null, 'stock'], [null, null, null], ['Pen', 'x', null], ['', '', '']]))
      .toEqual([{ name: 'Pen' }]);
  });

  test('a "__proto__" header cannot pollute Object.prototype', () => {
    const [row] = rowsToObjects([['__proto__', 'name'], ['{"polluted":true}', 'Pen']]);
    expect(row.__proto__).toBe('{"polluted":true}');
    expect({}.polluted).toBeUndefined();
    expect(Object.getPrototypeOf(row)).toBeNull();
  });

  test('an empty sheet has no rows', () => {
    expect(rowsToObjects([])).toEqual([]);
    expect(rowsToObjects([['name']])).toEqual([]);
  });
});

describe('objectsToSheet', () => {
  test('builds a header row from every key, in first-seen order', () => {
    expect(objectsToSheet([{ a: 1, b: 'x' }, { b: 'y', c: true }])).toEqual([
      ['a', 'b', 'c'],
      [1, 'x', null],
      [null, 'y', true],
    ]);
  });

  test('keeps dates and stringifies other values', () => {
    const d = new Date('2026-01-01T00:00:00Z');
    expect(objectsToSheet([{ when: d, what: { n: 1 }, none: undefined }])).toEqual([
      ['when', 'what', 'none'],
      [d, '[object Object]', null],
    ]);
  });
});
