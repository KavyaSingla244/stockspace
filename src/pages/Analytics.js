import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, where, Timestamp, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { TRANSACTION_TYPES } from '../utils/stockUtils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import * as XLSX from 'xlsx';

// Only these transaction types count as actual "sales" for velocity purposes
const SALE_TYPES = ['sale'];

// These reduce stock but are NOT sales — tracked separately
const LOSS_TYPES = ['writeoff'];

export default function Analytics() {
  const { orgId } = useAuth();
  const [products, setProducts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [days, setDays] = useState(30);
  const [slowThreshold, setSlowThreshold] = useState(2);
  const [overstockDays, setOverstockDays] = useState(60);
  const [activeTab, setActiveTab] = useState('velocity');

  useEffect(() => {
    if (!orgId) return;
    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), where('orgId', '==', orgId)),
      snap => setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
    return unsubProducts;
  }, [orgId]);

  useEffect(() => {
    if (!orgId) return;

    let q;
    if (days === 0) {
      q = query(
        collection(db, 'activityLog'),
        where('orgId', '==', orgId),
        where('transactionType', 'in', ['sale', 'writeoff']),
        orderBy('timestamp', 'desc'),
        limit(2000)   // cap all-time to last 2000 relevant entries
      );
    } else {
      const since = Timestamp.fromDate(
        new Date(Date.now() - days * 24 * 60 * 60 * 1000)
      );
      q = query(
        collection(db, 'activityLog'),
        where('orgId', '==', orgId),
        where('transactionType', 'in', ['sale', 'writeoff']),
        where('timestamp', '>=', since),
        orderBy('timestamp', 'desc')
      );
    }

    const unsubLogs = onSnapshot(q, snap => {
      setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return unsubLogs;
  }, [orgId, days]);

  // Separate sales logs from loss logs
  const saleLogs  = logs.filter(l => SALE_TYPES.includes(l.transactionType));
  const lossLogs  = logs.filter(l => LOSS_TYPES.includes(l.transactionType));

  // Build sales map: productId -> { name, group, totalSold, totalLost }
  const productMap = {};

  saleLogs.forEach(log => {
    if (!productMap[log.productId]) {
      productMap[log.productId] = {
        name: log.productName,
        group: log.productGroup,
        totalSold: 0,
        totalLost: 0,
      };
    }
    productMap[log.productId].totalSold += log.quantity;
  });

  lossLogs.forEach(log => {
    if (!productMap[log.productId]) {
      productMap[log.productId] = {
        name: log.productName,
        group: log.productGroup,
        totalSold: 0,
        totalLost: 0,
      };
    }
    productMap[log.productId].totalLost += log.quantity;
  });

  const hasSpecificPeriod = days !== 0;

  const velocityData = Object.values(productMap)
    .filter(p => p.totalSold > 0)
    .map(p => ({
      ...p,
      avgPerDay: hasSpecificPeriod
        ? parseFloat((p.totalSold / days).toFixed(2))
        : null,
    }))
    .sort((a, b) => b.totalSold - a.totalSold);

  const slowMovers = hasSpecificPeriod
    ? velocityData.filter(p => p.avgPerDay !== null && p.avgPerDay < slowThreshold)
    : [];

  const overstockedProducts = products
    .filter(p => {
      const velocity = productMap[p.id]?.avgPerDay ?? 0;
      if (!hasSpecificPeriod) return false;
      if (velocity === 0) return p.stock > 0;
      return (p.stock / velocity) > overstockDays;
    })
    .map(p => {
      const velocity = productMap[p.id]?.avgPerDay ?? 0;
      const daysOfSupply = velocity > 0 ? Math.round(p.stock / velocity) : Infinity;
      return { ...p, velocity, daysOfSupply };
    })
    .sort((a, b) => {
      if (a.daysOfSupply === Infinity && b.daysOfSupply === Infinity) return 0;
      if (a.daysOfSupply === Infinity) return -1;
      if (b.daysOfSupply === Infinity) return 1;
      return b.daysOfSupply - a.daysOfSupply;
    });

  const periodLabel = days === 0 ? 'All time' : `${days}d`;

  const totalSold  = saleLogs.reduce((s, l) => s + l.quantity, 0);
  const totalLost  = lossLogs.reduce((s, l) => s + l.quantity, 0);

  const exportVelocity = () => {
    const rows = velocityData.map(p => ({
      'Product': p.name,
      'Group': p.group,
      [`Total Sold (${periodLabel})`]: p.totalSold,
      'Avg Units/Day': p.avgPerDay ?? '—',
      [`Write-offs (${periodLabel})`]: p.totalLost,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sales Velocity');
    XLSX.writeFile(wb, 'sales-velocity.xlsx');
  };

  const tabs = [
    { key: 'velocity', label: '📈 Sales Velocity' },
    { key: 'slow',     label: `🐢 Slow Movers (${slowMovers.length})` },
    { key: 'overstock',label: `📦 Overstocked (${overstockedProducts.length})` },
  ];

  const summaryCards = [
    { label: 'Products',    value: products.length,  color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Units Sold',  value: totalSold,         color: '#16a34a', bg: '#f0fdf4' },
    { label: 'Write-offs',  value: totalLost,         color: '#f97316', bg: '#fff7ed' },
    { label: 'Slow Movers', value: slowMovers.length, color: '#ef4444', bg: '#fef2f2' },
  ];

  return (
    <div>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Analytics</h1>
          <p style={styles.subtitle}>
            {days === 0 ? 'All time insights' : `Insights for the last ${days} days`}
          </p>
        </div>
        <div style={styles.periodSelector}>
          <label style={styles.periodLabel}>Period:</label>
          <select value={days} onChange={e => setDays(Number(e.target.value))} style={styles.select}>
            {[
              { value: 7,   label: 'Last 7 days' },
              { value: 14,  label: 'Last 14 days' },
              { value: 30,  label: 'Last 30 days' },
              { value: 60,  label: 'Last 60 days' },
              { value: 90,  label: 'Last 90 days' },
              { value: 180, label: 'Last 6 months' },
              { value: 365, label: 'Last 1 year' },
              { value: 0,   label: 'All time' },
            ].map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div style={styles.cards}>
        {summaryCards.map(card => (
          <div key={card.label} style={{ ...styles.card, backgroundColor: card.bg }} className="card-hover">
            <p style={{ ...styles.cardValue, color: card.color }}>{card.value}</p>
            <p style={styles.cardLabel}>{card.label}</p>
          </div>
        ))}
      </div>

      <div style={styles.tabs}>
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            style={activeTab === t.key ? styles.tabActive : styles.tabInactive}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Sales Velocity Tab */}
      {activeTab === 'velocity' && (
        <div>
          <div style={styles.sectionHeader}>
            <p style={styles.sectionSubtitle}>
              {days === 0
                ? 'All time units sold per product (rate unavailable for all-time period)'
                : `Units sold per product over the last ${days} days`}
            </p>
            <button onClick={exportVelocity} style={styles.exportBtn}>⬇ Export Excel</button>
          </div>
          {velocityData.length === 0 ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyTitle}>No sales recorded yet</p>
              <p style={styles.emptySubtitle}>Record a Sale transaction to see velocity data</p>
            </div>
          ) : (
            <>
              <div style={styles.chartWrapper}>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart
                    data={velocityData.slice(0, 15)}
                    margin={{ top: 10, right: 20, left: 0, bottom: 60 }}
                  >
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      angle={-35}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      }}
                      labelStyle={{ color: '#1e293b', fontWeight: '600' }}
                      itemStyle={{ color: '#64748b' }}
                    />
                    <Bar dataKey="totalSold" radius={[6, 6, 0, 0]} name="Units Sold">
                      {velocityData.slice(0, 15).map((_, i) => (
                        <Cell
                          key={i}
                          fill={i === 0 ? '#3b82f6' : i === 1 ? '#60a5fa' : i === 2 ? '#93c5fd' : '#dbeafe'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      {['#', 'Product', 'Group', `Total Sold (${periodLabel})`, 'Avg/Day', `Write-offs (${periodLabel})`].map(h => (
                        <th key={h} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {velocityData.map((p, i) => (
                      <tr key={i} style={styles.tr} className="table-row-hover">
                        <td style={{ ...styles.td, color: '#94a3b8', fontWeight: '600' }}>{i + 1}</td>
                        <td style={styles.tdName}>{p.name}</td>
                        <td style={styles.td}>
                          <span style={styles.groupBadge}>{p.group}</span>
                        </td>
                        <td style={styles.td}>
                          <span style={styles.soldValue}>{p.totalSold}</span>
                        </td>
                        <td style={{ ...styles.td, color: '#64748b' }}>
                          {p.avgPerDay !== null ? `${p.avgPerDay}/day` : '—'}
                        </td>
                        <td style={styles.td}>
                          {p.totalLost > 0
                            ? <span style={styles.lossValue}>{p.totalLost}</span>
                            : <span style={{ color: '#cbd5e1' }}>—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Slow Movers Tab */}
      {activeTab === 'slow' && (
        <div>
          <div style={styles.sectionHeader}>
            <p style={styles.sectionSubtitle}>
              {!hasSpecificPeriod
                ? 'Select a specific period to see slow movers'
                : `Products with sales below ${slowThreshold} units/day`}
            </p>
            {hasSpecificPeriod && (
              <div style={styles.thresholdRow}>
                <label style={styles.periodLabel}>Threshold:</label>
                <input
                  type="number"
                  min="0.1"
                  step="0.5"
                  value={slowThreshold}
                  onChange={e => setSlowThreshold(Number(e.target.value))}
                  style={styles.thresholdInput}
                />
                <span style={styles.periodLabel}>units/day</span>
              </div>
            )}
          </div>

          {!hasSpecificPeriod ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyTitle}>Not available for All time</p>
              <p style={styles.emptySubtitle}>Select a specific period to calculate slow movers</p>
            </div>
          ) : slowMovers.length === 0 ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyTitle}>No slow movers at this threshold</p>
              <p style={styles.emptySubtitle}>All products are selling above {slowThreshold} units/day</p>
            </div>
          ) : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {['Product', 'Group', `Total Sold (${periodLabel})`, 'Avg/Day'].map(h => (
                      <th key={h} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {slowMovers.map((p, i) => (
                    <tr key={i} style={styles.tr} className="table-row-hover">
                      <td style={styles.tdName}>{p.name}</td>
                      <td style={styles.td}><span style={styles.groupBadge}>{p.group}</span></td>
                      <td style={styles.td}><span style={styles.slowValue}>{p.totalSold}</span></td>
                      <td style={{ ...styles.td, color: '#f97316', fontWeight: '600' }}>
                        {p.avgPerDay}/day
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Overstock Tab */}
      {activeTab === 'overstock' && (
        <div>
          <div style={styles.sectionHeader}>
            <p style={styles.sectionSubtitle}>
              {!hasSpecificPeriod
                ? 'Select a specific period to calculate days of supply'
                : `Products with more than ${overstockDays} days of supply at current sales rate`}
            </p>
            {hasSpecificPeriod && (
              <div style={styles.thresholdRow}>
                <label style={styles.periodLabel}>Days of supply:</label>
                <input
                  type="number"
                  min="1"
                  value={overstockDays}
                  onChange={e => setOverstockDays(Number(e.target.value))}
                  style={styles.thresholdInput}
                />
              </div>
            )}
          </div>

          {!hasSpecificPeriod ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyTitle}>Not available for All time</p>
              <p style={styles.emptySubtitle}>Select a specific period to calculate overstock</p>
            </div>
          ) : overstockedProducts.length === 0 ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyTitle}>No overstocked products</p>
              <p style={styles.emptySubtitle}>All products are within {overstockDays} days of supply</p>
            </div>
          ) : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {['Product', 'Group', 'Current Stock', 'Avg Sales/Day', 'Days of Supply'].map(h => (
                      <th key={h} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {overstockedProducts.map((p, i) => (
                    <tr key={i} style={styles.tr} className="table-row-hover">
                      <td style={styles.tdName}>{p.name}</td>
                      <td style={styles.td}><span style={styles.groupBadge}>{p.group}</span></td>
                      <td style={{ ...styles.td, fontWeight: '600', color: '#1e293b' }}>{p.stock}</td>
                      <td style={{ ...styles.td, color: '#64748b' }}>
                        {p.velocity > 0 ? `${p.velocity}/day` : <span style={{ color: '#ef4444' }}>no sales</span>}
                      </td>
                      <td style={styles.td}>
                        <span style={styles.overstockValue}>
                          {p.daysOfSupply === Infinity ? '∞ days' : `${p.daysOfSupply} days`}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
  periodSelector: { display: 'flex', alignItems: 'center', gap: '8px' },
  periodLabel: { fontSize: '13px', color: '#64748b' },
  select: {
    padding: '8px 14px', backgroundColor: '#ffffff',
    border: '1.5px solid #e2e8f0', borderRadius: '8px',
    color: '#1e293b', fontSize: '13px', cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  },
  cards: {
    display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: '12px', marginBottom: '24px',
  },
  card: {
    borderRadius: '12px', padding: '20px',
    border: '1px solid #e2e8f0', transition: 'all 0.2s ease',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  },
  cardValue: { fontSize: '32px', fontWeight: '800', marginBottom: '4px' },
  cardLabel: { fontSize: '13px', color: '#64748b', fontWeight: '500' },
  tabs: {
    display: 'flex', gap: '4px', marginBottom: '20px',
    backgroundColor: '#f1f5f9', padding: '4px', borderRadius: '10px',
    width: 'fit-content',
  },
  tabActive: {
    padding: '8px 18px', borderRadius: '8px', border: 'none',
    backgroundColor: '#ffffff', color: '#1e293b', fontSize: '13px',
    fontWeight: '600', cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
  },
  tabInactive: {
    padding: '8px 18px', borderRadius: '8px', border: 'none',
    backgroundColor: 'transparent', color: '#64748b', fontSize: '13px', cursor: 'pointer',
  },
  sectionHeader: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px',
  },
  sectionSubtitle: { fontSize: '13px', color: '#64748b' },
  exportBtn: {
    padding: '8px 16px', backgroundColor: '#ffffff',
    border: '1.5px solid #e2e8f0', color: '#475569',
    borderRadius: '8px', fontSize: '13px', cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  },
  chartWrapper: {
    backgroundColor: '#ffffff', borderRadius: '12px', padding: '20px',
    marginBottom: '16px', border: '1px solid #e2e8f0',
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
  },
  thresholdRow: { display: 'flex', alignItems: 'center', gap: '8px' },
  thresholdInput: {
    width: '70px', padding: '7px 10px', backgroundColor: '#ffffff',
    border: '1.5px solid #e2e8f0', borderRadius: '8px',
    color: '#1e293b', fontSize: '13px',
  },
  emptyState: {
    textAlign: 'center', padding: '60px 24px', backgroundColor: '#ffffff',
    borderRadius: '12px', border: '1px solid #e2e8f0',
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
  },
  emptyTitle: { fontSize: '16px', fontWeight: '600', color: '#1e293b', marginBottom: '8px' },
  emptySubtitle: { fontSize: '13px', color: '#94a3b8' },
  tableWrapper: {
    backgroundColor: '#ffffff', borderRadius: '12px',
    border: '1px solid #e2e8f0', overflow: 'hidden',
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
  },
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
    padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '500',
  },
  soldValue: {
    backgroundColor: '#eff6ff', color: '#3b82f6',
    padding: '3px 12px', borderRadius: '6px', fontWeight: '700', fontSize: '14px',
  },
  slowValue: {
    backgroundColor: '#fff7ed', color: '#f97316',
    padding: '3px 12px', borderRadius: '6px', fontWeight: '700', fontSize: '14px',
  },
  lossValue: {
    backgroundColor: '#fff7ed', color: '#f97316',
    padding: '3px 12px', borderRadius: '6px', fontWeight: '700', fontSize: '14px',
  },
  overstockValue: {
    backgroundColor: '#fef2f2', color: '#ef4444',
    padding: '3px 12px', borderRadius: '6px', fontWeight: '700', fontSize: '14px',
  },
};