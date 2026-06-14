import React, { useState, useEffect, useCallback } from 'react';
import {
  collection, query, orderBy, where,
  getDocs, limit, startAfter, Timestamp
} from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { TRANSACTION_TYPES } from '../utils/stockUtils';
import * as XLSX from 'xlsx';

const PAGE_SIZE = 50;

const DATE_PRESETS = [
  { label: 'Last 24h',  value: 'day' },
  { label: 'Last 7d',   value: 'week' },
  { label: 'Last 30d',  value: 'month' },
  { label: 'Last Year', value: 'year' },
  { label: 'All time',  value: 'all' },
];

function getDateThreshold(preset) {
  const now = Date.now();
  switch (preset) {
    case 'day':   return new Date(now - 1   * 24 * 60 * 60 * 1000);
    case 'week':  return new Date(now - 7   * 24 * 60 * 60 * 1000);
    case 'month': return new Date(now - 30  * 24 * 60 * 60 * 1000);
    case 'year':  return new Date(now - 365 * 24 * 60 * 60 * 1000);
    default:      return null;
  }
}

export default function ActivityLog() {
  const { orgId } = useAuth();

  const [logs, setLogs]               = useState([]);
  const [lastDoc, setLastDoc]         = useState(null);   // pagination cursor
  const [hasMore, setHasMore]         = useState(false);
  const [loading, setLoading]         = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Filters
  const [search, setSearch]           = useState('');
  const [filterTypes, setFilterTypes] = useState([]);
  const [filterUser, setFilterUser]   = useState('All');
  const [datePreset, setDatePreset]   = useState('month'); // default: last 30 days

  // Build the base Firestore query — date preset is server-side
  const buildQuery = useCallback((cursor = null) => {
    const threshold = getDateThreshold(datePreset);
    const constraints = [
      where('orgId', '==', orgId),
      orderBy('timestamp', 'desc'),
    ];
    if (threshold) {
      constraints.push(where('timestamp', '>=', Timestamp.fromDate(threshold)));
    }
    constraints.push(limit(PAGE_SIZE));
    if (cursor) constraints.push(startAfter(cursor));

    return query(collection(db, 'activityLog'), ...constraints);
  }, [orgId, datePreset]);

  // Fetch first page — runs whenever date preset changes
  const fetchFirstPage = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setLogs([]);
    setLastDoc(null);
    setHasMore(false);
    try {
      const snap = await getDocs(buildQuery());
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setLogs(data);
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === PAGE_SIZE);
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    } finally {
      setLoading(false);
    }
  }, [buildQuery, orgId]);

  // Fetch next page
  const fetchNextPage = async () => {
    if (!lastDoc || loadingMore) return;
    setLoadingMore(true);
    try {
      const snap = await getDocs(buildQuery(lastDoc));
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setLogs(prev => [...prev, ...data]);
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === PAGE_SIZE);
    } catch (err) {
      console.error('Failed to fetch more logs:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  // Re-fetch when date preset changes
  useEffect(() => {
    fetchFirstPage();
  }, [fetchFirstPage]);

  // Reset client-side filters when date preset changes
  // so user isn't confused by stale filter state
  useEffect(() => {
    setSearch('');
    setFilterTypes([]);
    setFilterUser('All');
  }, [datePreset]);

  const toggleType = (type) => {
    setFilterTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  // All users seen in currently loaded logs
  const users = ['All', ...new Set(logs.map(l => l.userName).filter(Boolean))];

  // Client-side filtering on top of loaded pages
  const filtered = logs
    .filter(l => filterTypes.length === 0 || filterTypes.includes(l.transactionType))
    .filter(l => filterUser === 'All' || l.userName === filterUser)
    .filter(l => l.productName?.toLowerCase().includes(search.toLowerCase()));

  const exportToExcel = () => {
    const rows = filtered.map(l => ({
      'Time': l.timestamp?.toDate().toLocaleString() || '',
      'Product': l.productName,
      'Group': l.productGroup,
      'Type': TRANSACTION_TYPES[l.transactionType]?.label || l.transactionType,
      'Delta': l.delta > 0 ? `+${l.delta}` : l.delta,
      'Old Stock': l.oldStock,
      'New Stock': l.newStock,
      'User': l.userName,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Activity Log');
    XLSX.writeFile(wb, 'activity-log.xlsx');
  };

  return (
    <div>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Activity Log</h1>
          <p style={styles.subtitle}>
            {loading
              ? 'Loading...'
              : `Showing ${filtered.length} of ${logs.length} loaded entries`}
          </p>
        </div>
        <button onClick={exportToExcel} style={styles.exportBtn}>⬇ Export Excel</button>
      </div>

      {/* Filters */}
      <div style={styles.filtersWrapper}>

        {/* Search */}
        <input
          type="text"
          placeholder="Search products... (within loaded entries)"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={styles.search}
        />

        {/* Date preset — server-side, triggers re-fetch */}
        <div style={styles.filterRow}>
          <span style={styles.filterLabel}>Period:</span>
          <div style={styles.pillGroup}>
            {DATE_PRESETS.map(p => (
              <button
                key={p.value}
                onClick={() => setDatePreset(p.value)}
                style={datePreset === p.value ? styles.pillActive : styles.pillInactive}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Transaction type multi-select — client-side */}
        <div style={styles.filterRow}>
          <span style={styles.filterLabel}>Type:</span>
          <div style={styles.pillGroup}>
            <button
              onClick={() => setFilterTypes([])}
              style={filterTypes.length === 0 ? styles.pillActive : styles.pillInactive}
            >
              All
            </button>
            {Object.entries(TRANSACTION_TYPES).map(([type, txn]) => {
              const isActive = filterTypes.includes(type);
              return (
                <button
                  key={type}
                  onClick={() => toggleType(type)}
                  style={{
                    ...styles.pillInactive,
                    backgroundColor: isActive ? txn.color : '#ffffff',
                    color: isActive ? '#ffffff' : '#64748b',
                    borderColor: isActive ? txn.color : '#e2e8f0',
                    fontWeight: isActive ? '600' : '400',
                  }}
                >
                  {txn.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* User filter — client-side */}
        <div style={styles.filterRow}>
          <span style={styles.filterLabel}>User:</span>
          <select
            value={filterUser}
            onChange={e => setFilterUser(e.target.value)}
            style={styles.select}
          >
            {users.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>

        {/* Info hint about client-side filters */}
        {(filterTypes.length > 0 || filterUser !== 'All' || search) && (
          <p style={styles.filterHint}>
            Filtering within {logs.length} loaded entries.
            {hasMore && ' Load more entries below to search further back.'}
          </p>
        )}
      </div>

      {/* Table */}
      <div style={styles.tableWrapper}>
        {loading ? (
          <div style={styles.loadingState}>
            <p style={styles.loadingText}>Loading activity log...</p>
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                {['Time', 'Product', 'Group', 'Type', 'Change', 'Old Stock', 'New Stock', 'User'].map(h => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(log => {
                const txn = TRANSACTION_TYPES[log.transactionType];
                const delta = log.delta;
                return (
                  <tr key={log.id} style={styles.tr}>
                    <td style={{ ...styles.td, color: '#94a3b8', whiteSpace: 'nowrap', fontSize: '12px' }}>
                      {log.timestamp?.toDate().toLocaleString() || '—'}
                    </td>
                    <td style={styles.tdName}>{log.productName}</td>
                    <td style={styles.td}>
                      <span style={styles.groupBadge}>{log.productGroup}</span>
                    </td>
                    <td style={styles.td}>
                      <span style={{
                        backgroundColor: txn?.bg || '#f1f5f9',
                        color: txn?.color || '#64748b',
                        padding: '3px 10px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: '600',
                        border: `1px solid ${txn?.color || '#e2e8f0'}44`,
                      }}>
                        {txn?.label || log.transactionType}
                      </span>
                    </td>
                    <td style={{
                      ...styles.td,
                      fontWeight: '700',
                      fontSize: '15px',
                      color: delta > 0 ? '#16a34a' : delta < 0 ? '#ef4444' : '#64748b',
                    }}>
                      {delta > 0 ? `+${delta}` : delta}
                    </td>
                    <td style={{ ...styles.td, color: '#94a3b8' }}>{log.oldStock}</td>
                    <td style={{ ...styles.td, fontWeight: '600', color: '#1e293b' }}>{log.newStock}</td>
                    <td style={{ ...styles.td, color: '#64748b', fontSize: '13px' }}>{log.userName}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && !loading && (
                <tr>
                  <td colSpan="8" style={styles.emptyRow}>
                    {logs.length === 0
                      ? 'No activity in this period'
                      : 'No entries match your filters'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Load more */}
      {hasMore && !loading && (
        <div style={styles.loadMoreWrapper}>
          <button
            onClick={fetchNextPage}
            disabled={loadingMore}
            style={loadingMore ? styles.loadMoreBtnDisabled : styles.loadMoreBtn}
          >
            {loadingMore ? 'Loading...' : `Load ${PAGE_SIZE} more entries`}
          </button>
          <p style={styles.loadMoreHint}>
            {logs.length} entries loaded so far
          </p>
        </div>
      )}

      {!hasMore && logs.length > 0 && !loading && (
        <p style={styles.allLoadedHint}>
          All {logs.length} entries loaded for this period
        </p>
      )}
    </div>
  );
}

const styles = {
  header: {
    display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
    marginBottom: '24px', flexWrap: 'wrap', gap: '12px',
  },
  title: { fontSize: '24px', fontWeight: '700', color: '#1e293b', marginBottom: '4px' },
  subtitle: { fontSize: '14px', color: '#64748b' },
  exportBtn: {
    padding: '9px 18px', backgroundColor: '#ffffff',
    border: '1.5px solid #e2e8f0', color: '#475569',
    borderRadius: '8px', fontSize: '13px', fontWeight: '500',
    cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  },
  filtersWrapper: {
    display: 'flex', flexDirection: 'column', gap: '10px',
    marginBottom: '16px', backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px 16px',
  },
  search: {
    padding: '9px 14px', backgroundColor: '#f8fafc',
    border: '1.5px solid #e2e8f0', borderRadius: '8px',
    color: '#1e293b', fontSize: '14px', width: '300px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  },
  filterRow: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
  filterLabel: {
    fontSize: '12px', fontWeight: '600', color: '#64748b',
    whiteSpace: 'nowrap', minWidth: '44px',
  },
  pillGroup: { display: 'flex', gap: '6px', flexWrap: 'wrap' },
  pillActive: {
    padding: '5px 14px', borderRadius: '20px', border: 'none',
    backgroundColor: '#3b82f6', color: '#fff',
    fontSize: '12px', cursor: 'pointer', fontWeight: '600',
  },
  pillInactive: {
    padding: '5px 14px', borderRadius: '20px',
    border: '1.5px solid #e2e8f0', backgroundColor: '#ffffff',
    color: '#64748b', fontSize: '12px', cursor: 'pointer',
  },
  select: {
    padding: '7px 12px', backgroundColor: '#ffffff',
    border: '1.5px solid #e2e8f0', borderRadius: '8px',
    color: '#1e293b', fontSize: '13px', cursor: 'pointer',
  },
  filterHint: { fontSize: '12px', color: '#94a3b8', fontStyle: 'italic', marginTop: '2px' },
  tableWrapper: {
    backgroundColor: '#ffffff', borderRadius: '12px',
    border: '1px solid #e2e8f0', overflow: 'hidden',
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
  },
  loadingState: { padding: '60px', textAlign: 'center' },
  loadingText: { color: '#94a3b8', fontSize: '14px' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    padding: '13px 16px', textAlign: 'left', color: '#64748b',
    fontSize: '12px', fontWeight: '600', textTransform: 'uppercase',
    letterSpacing: '0.05em', backgroundColor: '#f8fafc',
    whiteSpace: 'nowrap', borderBottom: '1px solid #e2e8f0',
  },
  tr: { borderBottom: '1px solid #f1f5f9', transition: 'all 0.15s ease' },
  tdName: { padding: '13px 16px', color: '#1e293b', fontSize: '14px', fontWeight: '500' },
  td: { padding: '13px 16px', color: '#374151', fontSize: '14px' },
  groupBadge: {
    backgroundColor: '#eff6ff', color: '#3b82f6',
    padding: '3px 10px', borderRadius: '20px',
    fontSize: '12px', fontWeight: '500',
  },
  emptyRow: {
    padding: '60px', textAlign: 'center',
    color: '#94a3b8', fontSize: '14px',
  },
  loadMoreWrapper: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: '8px', padding: '24px 0',
  },
  loadMoreBtn: {
    padding: '10px 24px', backgroundColor: '#ffffff',
    border: '1.5px solid #e2e8f0', color: '#475569',
    borderRadius: '8px', fontSize: '13px', fontWeight: '500',
    cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  },
  loadMoreBtnDisabled: {
    padding: '10px 24px', backgroundColor: '#f8fafc',
    border: '1.5px solid #e2e8f0', color: '#94a3b8',
    borderRadius: '8px', fontSize: '13px', cursor: 'not-allowed',
  },
  loadMoreHint: { fontSize: '12px', color: '#94a3b8' },
  allLoadedHint: {
    textAlign: 'center', padding: '16px 0',
    fontSize: '12px', color: '#cbd5e1',
  },
};