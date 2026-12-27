// Every caller-supplied string is escaped before it goes into the popup's HTML.
// Product names, groups and notes are user input, and the popup shares this
// app's origin, so unescaped markup there would run as script with the
// opener's privileges (stored XSS).
export function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** A cell is a plain value, or an object with a value and extra inline CSS. */
export type PrintCell = string | number | null | undefined | { value: string | number | null | undefined; style?: string };

export interface PrintTableOptions {
  title: string;
  subtitle?: string;
  columns: string[];
  rows: PrintCell[][];
  styles?: { colWidths?: string[] };
}

function cellText(cell: PrintCell): string {
  const v = cell !== null && typeof cell === 'object' ? cell.value : cell;
  return v === null || v === undefined || v === '' ? '—' : escapeHtml(v);
}

export default function printTable({ title, subtitle, columns, rows, styles = {} }: PrintTableOptions): void {
  const colWidths = styles.colWidths || columns.map(() => `${100 / columns.length}%`);

  const headerCells = columns.map((col, i) =>
    `<th style="width:${colWidths[i]};padding:8px 10px;text-align:left;
      background:#f8fafc;color:#475569;font-size:11px;font-weight:700;
      text-transform:uppercase;letter-spacing:0.05em;border-bottom:2px solid #e2e8f0;
      white-space:nowrap;">${escapeHtml(col)}</th>`
  ).join('');

  const bodyRows = rows.map((row, ri) =>
    `<tr style="background:${ri % 2 === 0 ? '#ffffff' : '#f8fafc'};">
      ${row.map((cell, ci) =>
        `<td style="width:${colWidths[ci]};padding:7px 10px;font-size:12px;
          color:#1e293b;border-bottom:1px solid #f1f5f9;
          ${cell !== null && typeof cell === 'object' ? cell.style || '' : ''}">${cellText(cell)}</td>`
      ).join('')}
    </tr>`
  ).join('');

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
    <title>${escapeHtml(title)}</title>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
             padding: 24px; color: #1e293b; }
      .header { margin-bottom: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 14px; }
      .title { font-size: 20px; font-weight: 700; color: #0f172a; margin-bottom: 4px; }
      .subtitle { font-size: 12px; color: #64748b; }
      .meta { font-size: 11px; color: #94a3b8; margin-top: 4px; }
      table { width: 100%; border-collapse: collapse; }
      @media print {
        body { padding: 12px; }
        @page { margin: 1cm; size: landscape; }
      }
    </style>
  </head><body>
    <div class="header">
      <div class="title">${escapeHtml(title)}</div>
      ${subtitle ? `<div class="subtitle">${escapeHtml(subtitle)}</div>` : ''}
      <div class="meta">Printed on ${new Date().toLocaleString()}</div>
    </div>
    <table>
      <thead><tr>${headerCells}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
  </body></html>`;

  const win = window.open('', '_blank', 'width=900,height=650');
  if (!win) { alert('Please allow popups to print.'); return; }
  win.document.write(html);
  win.document.close();
  win.focus();
  // slight delay so fonts/layout settle before print dialog
  setTimeout(() => { win.print(); win.close(); }, 400);
}