import React, { useState, useEffect, useCallback } from 'react';
import {
  collection, query, where, orderBy,
  limit, startAfter, getDocs
} from 'firebase/firestore';
import { db } from '../firebase';
import { TRANSACTION_TYPES } from '../utils/stockUtils';

const PAGE_SIZE = 30;

export default function ProductHistory({ product, onClose }) {
  const [logs, setLogs]               = useState([]);
  const [lastDoc, setLastDoc]         = useState(null);
  const [hasMore, setHasMore]         = useState(false);
  const [loading, setLoading]         = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const buildQuery = useCallback((cursor = null) => {
    const constraints = [
      where('productId', '==', product.id),
      orderBy('timestamp', 'desc'),
      limit(PAGE_SIZE),
    ];
    if (cursor) constraints.push(startAfter(cursor));
    return query(collection(db, 'activityLog'), ...constraints);
  }, [product.id]);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const snap = await getDocs(buildQuery());
        setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        setLastDoc(snap.docs[snap.docs.length - 1] || null);
        setHasMore(snap.docs.length === PAGE_SIZE);
      } catch (err) {
        console.error('Failed to fetch product history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [buildQuery]);

  const fetchMore = async () => {
    if (!lastDoc || loadingMore) return;
    setLoadingMore(true);
    try {
      const snap = await getDocs(buildQuery(lastDoc));
      setLogs(prev => [...prev, ...snap.docs.map(d => ({ id: d.id, ...d.data() }))]);
      setLastDoc(snap.docs[snap.docs.length - 1] || null);
      setHasMore(snap.docs.length === PAGE_SIZE);
    } catch (err) {
      console.error('Failed to fetch more:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.drawer} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={styles.header}>
          <div>
            <h2 style={styles.title}>{product.name}</h2>
            <p style={styles.subtitle}>
              Stock history · Current stock: <strong>{product.stock}</strong>
              {product.minStock != null && ` · Min: ${product.minStock}`}
              {` · MOQ: ${product.moq}`}
            </p>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        {/* Summary strip */}
        <div style={styles.summaryStrip}>
          {[
            {
              label: 'Total In',
              value: '+' + logs.filter(l => l.delta > 0).reduce((s, l) => s + l.delta, 0),
              color: '#16a34a',
              bg: '#f0fdf4',
            },
            {
              label: 'Total Out',
              value: logs.filter(l => l.delta < 0).reduce((s, l) => s + l.delta, 0),
              color: '#ef4444',
              bg: '#fef2f2',
            },
            {
              label: 'Transactions',
              value: logs.length + (hasMore ? '+' : ''),
              color: '#3b82f6',
              bg: '#eff6ff',
            },
          ].map(card => (
            <div key={card.label} style={{ ...styles.summaryCard, backgroundColor: card.bg }}>
              <span style={{ ...styles.summaryValue, color: card.color }}>{card.value}</span>
              <span style={styles.summaryLabel}>{card.label}</span>
            </div>
          ))}
        </div>

        {/* Log table */}
        <div style={styles.tableWrapper}>
          {loading ? (
            <div style={styles.loadingState}>Loading history...</div>
          ) : logs.length === 0 ? (
            <div style={styles.loadingState}>No transactions recorded yet</div>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  {['Time', 'Type', 'Change', 'Stock After', 'User'].map(h => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map(log => {
                  const txn = TRANSACTION_TYPES[log.transactionType];
                  return (
                    <tr key={log.id} style={styles.tr}>
                      <td style={{ ...styles.td, color: '#94a3b8', fontSize: '12px', whiteSpace: 'nowrap' }}>
                        {log.timestamp?.toDate().toLocaleString() || '—'}
                      </td>
                      <td style={styles.td}>
                        <span style={{
                          backgroundColor: txn?.bg || '#f1f5f9',
                          color: txn?.color || '#64748b',
                          padding: '3px 10px', borderRadius: '20px',
                          fontSize: '12px', fontWeight: '600',
                          border: `1px solid ${txn?.color || '#e2e8f0'}44`,
                        }}>
                          {txn?.label || log.transactionType}
                        </span>
                      </td>
                      <td style={{
                        ...styles.td, fontWeight: '700', fontSize: '15px',
                        color: log.delta > 0 ? '#16a34a' : log.delta < 0 ? '#ef4444' : '#64748b',
                      }}>
                        {log.delta > 0 ? `+${log.delta}` : log.delta}
                      </td>
                      <td style={{ ...styles.td, fontWeight: '600', color: '#1e293b' }}>
                        {log.newStock}
                      </td>
                      <td style={{ ...styles.td, color: '#64748b', fontSize: '13px' }}>
                        {log.userName}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Load more */}
        {hasMore && !loading && (
          <div style={styles.loadMoreRow}>
            <button
              onClick={fetchMore}
              disabled={loadingMore}
              style={loadingMore ? styles.loadMoreBtnDisabled : styles.loadMoreBtn}
            >
              {loadingMore ? 'Loading...' : `Load ${PAGE_SIZE} more`}
            </button>
            <span style={styles.loadMoreHint}>{logs.length} entries loaded</span>
          </div>
        )}

        {!hasMore && logs.length > 0 && !loading && (
          <p style={styles.allLoadedHint}>All {logs.length} entries loaded</p>
        )}
      </div>
    </div>
  );
}

const styles = {
  overlay: { position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.4)', display: 'flex', justifyContent: 'flex-end', zIndex: 1000, backdropFilter: 'blur(2px)' },
  drawer: { backgroundColor: '#ffffff', width: '100%', maxWidth: '600px', height: '100%', display: 'flex', flexDirection: 'column', boxShadow: '-8px 0 40px rgba(0,0,0,0.15)', overflow: 'hidden' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '24px 24px 16px', borderBottom: '1px solid #e2e8f0', flexShrink: 0 },
  title: { fontSize: '18px', fontWeight: '700', color: '#1e293b', marginBottom: '4px' },
  subtitle: { fontSize: '13px', color: '#64748b' },
  closeBtn: { background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer', padding: '4px', flexShrink: 0 },
  summaryStrip: { display: 'flex', gap: '12px', padding: '16px 24px', borderBottom: '1px solid #f1f5f9', flexShrink: 0 },
  summaryCard: { flex: 1, borderRadius: '8px', padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '2px' },
  summaryValue: { fontSize: '20px', fontWeight: '800' },
  summaryLabel: { fontSize: '11px', color: '#64748b', fontWeight: '500' },
  tableWrapper: { flex: 1, overflowY: 'auto', padding: '0' },
  loadingState: { padding: '60px', textAlign: 'center', color: '#94a3b8', fontSize: '14px' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '11px 16px', textAlign: 'left', color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', backgroundColor: '#f8fafc', whiteSpace: 'nowrap', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0 },
  tr: { borderBottom: '1px solid #f1f5f9' },
  td: { padding: '12px 16px', color: '#374151', fontSize: '14px' },
  loadMoreRow: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '16px 24px', borderTop: '1px solid #f1f5f9', flexShrink: 0 },
  loadMoreBtn: { padding: '8px 20px', backgroundColor: '#ffffff', border: '1.5px solid #e2e8f0', color: '#475569', borderRadius: '8px', fontSize: '13px', cursor: 'pointer' },
  loadMoreBtnDisabled: { padding: '8px 20px', backgroundColor: '#f8fafc', border: '1.5px solid #e2e8f0', color: '#94a3b8', borderRadius: '8px', fontSize: '13px', cursor: 'not-allowed' },
  loadMoreHint: { fontSize: '12px', color: '#94a3b8' },
  allLoadedHint: { textAlign: 'center', padding: '12px', fontSize: '12px', color: '#cbd5e1', flexShrink: 0 },
};