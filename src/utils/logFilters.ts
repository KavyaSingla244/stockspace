// Date-range presets and sorting for the activity log.
export type DatePreset = 'day' | 'week' | 'month' | 'year' | 'all';
export type SortDir = 'asc' | 'desc';



export const DATE_PRESETS: { label: string; value: DatePreset }[] = [
  { label: 'Last 24h',  value: 'day' },
  { label: 'Last 7d',   value: 'week' },
  { label: 'Last 30d',  value: 'month' },
  { label: 'Last Year', value: 'year' },
  { label: 'All time',  value: 'all' },
];

export const SORT_OPTIONS = [
  { key: 'timestamp',    label: 'Time',       icon: '🕐' },
  { key: 'delta',        label: 'Change',     icon: '↕️' },
  { key: 'oldStock',     label: 'Old Stock',  icon: '📦' },
  { key: 'newStock',     label: 'New Stock',  icon: '📬' },
  { key: 'userName',     label: 'User',       icon: '👤' },
  { key: 'productGroup', label: 'Group',      icon: '🏷️' },
];

/** The earliest timestamp a preset includes, or null for all time. */
export function getDateThreshold(preset: string): Date | null {
  const now = Date.now();
  switch (preset) {
    case 'day':   return new Date(now - 1   * 24 * 60 * 60 * 1000);
    case 'week':  return new Date(now - 7   * 24 * 60 * 60 * 1000);
    case 'month': return new Date(now - 30  * 24 * 60 * 60 * 1000);
    case 'year':  return new Date(now - 365 * 24 * 60 * 60 * 1000);
    default:      return null;
  }
}

/**
 * Sorts log rows by a column. Rows arrive newest first, so a time sort only
 * needs reversing; other columns sort case-insensitively with blanks first.
 */
export function sortLogs<T extends object>(logs: T[], sortKey: string | null, sortDir: SortDir): T[] {
  if (!sortKey || sortKey === 'timestamp') {
    return sortDir === 'asc' ? [...logs].reverse() : logs;
  }
  return [...logs].sort((a, b) => {
    let av = (a as Record<string, unknown>)[sortKey] as string | number, bv = (b as Record<string, unknown>)[sortKey] as string | number;
    if (av == null) av = '';
    if (bv == null) bv = '';
    if (typeof av === 'string') av = av.toLowerCase();
    if (typeof bv === 'string') bv = bv.toLowerCase();
    if (av < bv) return sortDir === 'asc' ? -1 : 1;
    if (av > bv) return sortDir === 'asc' ?  1 : -1;
    return 0;
  });
}
