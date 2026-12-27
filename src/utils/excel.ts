// Excel import/export. Uses read-excel-file / write-excel-file, which are
// maintained and have no open advisories; the npm build of SheetJS (xlsx) had
// unfixed prototype-pollution and ReDoS advisories, and this code parses files
// that users upload.
import readXlsxFile from 'read-excel-file/browser';
import writeXlsxFile from 'write-excel-file/browser';

export type CellValue = string | number | boolean | Date | null;
export type RowObject = Record<string, CellValue>;

const MAX_IMPORT_ROWS = 5000;

/**
 * Converts a sheet (first row = headers) to one object per data row, keyed by
 * header text. Blank rows are skipped. Keys like "__proto__" can't reach the
 * prototype because the objects have none.
 */
export function rowsToObjects(sheet: CellValue[][]): RowObject[] {
  const [header, ...body] = sheet;
  if (!header) return [];
  const keys = header.map(h => (h == null ? '' : String(h).trim()));
  const out: RowObject[] = [];
  for (const row of body) {
    if (!row.some(v => v !== null && v !== '')) continue;
    const obj: RowObject = Object.create(null);
    keys.forEach((k, i) => { if (k && row[i] !== null && row[i] !== undefined) obj[k] = row[i]; });
    out.push(obj);
  }
  return out;
}

/** Reads the first sheet of an .xlsx file into row objects. */
export async function readSpreadsheet(file: Blob): Promise<RowObject[]> {
  const sheets = await readXlsxFile(file);
  const data = (sheets[0]?.data ?? []) as CellValue[][];
  if (data.length - 1 > MAX_IMPORT_ROWS) {
    throw new Error(`File has more than ${MAX_IMPORT_ROWS} rows.`);
  }
  return rowsToObjects(data);
}

/** Converts row objects to a header row plus data rows, in first-seen key order. */
export function objectsToSheet(rows: Record<string, unknown>[]): CellValue[][] {
  const headers: string[] = [];
  for (const r of rows) for (const k of Object.keys(r)) if (!headers.includes(k)) headers.push(k);
  const cell = (v: unknown): CellValue => {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' || v instanceof Date) return v;
    return String(v);
  };
  return [headers, ...rows.map(r => headers.map(h => cell(r[h])))];
}

/** Downloads row objects as a one-sheet .xlsx file. */
export async function downloadSpreadsheet(
  rows: Record<string, unknown>[],
  sheetName: string,
  fileName: string,
): Promise<void> {
  await writeXlsxFile(objectsToSheet(rows), { sheet: sheetName }).toFile(fileName);
}
