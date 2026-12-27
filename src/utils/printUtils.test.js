import printTable, { escapeHtml } from './printUtils';

describe('escapeHtml', () => {
  test('escapes every HTML-significant character', () => {
    expect(escapeHtml(`<a href="x" onclick='y'>&</a>`))
      .toBe('&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  });

  test('stringifies numbers', () => {
    expect(escapeHtml(0)).toBe('0');
  });
});

describe('printTable', () => {
  let written;
  beforeEach(() => {
    jest.useFakeTimers();
    written = '';
    window.open = jest.fn(() => ({
      document: { write: (h) => { written += h; }, close: jest.fn() },
      focus: jest.fn(), print: jest.fn(), close: jest.fn(),
    }));
  });
  afterEach(() => jest.useRealTimers());

  test('user-supplied text cannot inject markup into the print window', () => {
    const payload = '<img src=x onerror=alert(1)>';
    printTable({
      title: payload,
      subtitle: payload,
      columns: [payload, 'Qty'],
      rows: [[payload, { value: payload, style: 'color:red;' }]],
    });
    expect(written).not.toContain('<img');
    expect(written).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  test('keeps zero values and shows a dash for empty cells', () => {
    printTable({ title: 'T', columns: ['A', 'B', 'C'], rows: [[0, null, { value: undefined }]] });
    expect(written).toMatch(/>0<\/td>/);
    expect((written.match(/>—<\/td>/g) || []).length).toBe(2);
  });
});
