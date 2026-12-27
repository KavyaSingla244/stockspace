import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { downloadSpreadsheet } from '../../utils/excel';
import printTable from '../../utils/printUtils';
import { buildSalesLossMap, computeVelocityData, computeSlowMovers, computeOverstockedProducts } from '../../utils/analyticsUtils';
import { SALE_TYPES, LOSS_TYPES, mobileStyles, styles } from './analyticsStyles';
import { PeriodSelector } from './PeriodSelector';

export function InventoryPage({ products, logs, days, setDays, isMobile }) {
  const [slowThreshold, setSlowThreshold] = useState(2);
  const [overstockDays, setOverstockDays] = useState(60);
  const [activeTab, setActiveTab] = useState('velocity');

  const saleLogs = logs.filter(l => SALE_TYPES.includes(l.transactionType));
  const lossLogs = logs.filter(l => LOSS_TYPES.includes(l.transactionType));
  const hasSpecificPeriod = days !== 0;
  const periodLabel = days === 0 ? 'All time' : `${days}d`;

  const productMap = buildSalesLossMap(saleLogs, lossLogs);
  const velocityData = computeVelocityData(productMap, days);
  const slowMovers = computeSlowMovers(velocityData, slowThreshold, hasSpecificPeriod);
  const overstockedProducts = computeOverstockedProducts(products, velocityData, overstockDays, hasSpecificPeriod);

  const totalSold = saleLogs.reduce((s, l) => s + l.quantity, 0);
  const totalLost = lossLogs.reduce((s, l) => s + l.quantity, 0);

  const exportVelocity = () => {
    const rows = velocityData.map(p => ({
      'Product': p.name,
      'Group': p.group,
      [`Total Sold (${periodLabel})`]: p.totalSold,
      'Avg Units/Day': p.avgPerDay ?? '—',
      [`Write-offs (${periodLabel})`]: p.totalLost,
    }));
    downloadSpreadsheet(rows, 'Sales Velocity', 'sales-velocity.xlsx');
  };
  const printVelocity = () => {
  printTable({
    title: 'Sales Velocity Report',
    subtitle: `${periodLabel} · ${velocityData.length} products with sales`,
    columns: ['Product', 'Group', `Total Sold (${periodLabel})`, 'Avg Units/Day', `Write-offs (${periodLabel})`],
    rows: velocityData.map(p => [
      p.name,
      p.group || '—',
      { value: p.totalSold, style: 'color:#3b82f6;font-weight:700;' },
      p.avgPerDay ?? '—',
      p.totalLost > 0 ? { value: p.totalLost, style: 'color:#f97316;font-weight:700;' } : '—',
    ]),
    styles: { colWidths: ['28%', '16%', '18%', '18%', '20%'] },
  });
};

  const summaryCards = [
    { label: 'Products',    value: products.length,        color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Units Sold',  value: totalSold,              color: '#16a34a', bg: '#f0fdf4' },
    { label: 'Write-offs',  value: totalLost,              color: '#f97316', bg: '#fff7ed' },
    { label: 'Slow Movers', value: slowMovers.length,      color: '#ef4444', bg: '#fef2f2' },
  ];

  const tabs = [
    { key: 'velocity',  label: '📈 Sales Velocity' },
    { key: 'slow',      label: `🐢 Slow Movers (${slowMovers.length})` },
    { key: 'overstock', label: `📦 Overstocked (${overstockedProducts.length})` },
  ];

  const MobileVelocityCards = () => (
    <div>
      {velocityData.map((p, i) => (
        <div key={i} style={mobileStyles.card}>
          <div style={mobileStyles.cardTopRow}>
            <div>
              <span style={mobileStyles.rank}>#{i + 1}</span>
              <span style={mobileStyles.name}>{p.name}</span>
            </div>
            <span style={{ ...mobileStyles.badge, backgroundColor: '#eff6ff', color: '#3b82f6' }}>{p.totalSold} sold</span>
          </div>
          <div style={mobileStyles.metaRow}>
            <span style={mobileStyles.groupBadge}>{p.group}</span>
            <span style={mobileStyles.metaText}>{p.avgPerDay !== null ? `${p.avgPerDay}/day` : '—'}</span>
            {p.totalLost > 0 && (
              <span style={{ ...mobileStyles.badge, backgroundColor: '#fff7ed', color: '#f97316' }}>{p.totalLost} written off</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  const MobileSlowCards = () => (
    <div>
      {slowMovers.map((p, i) => (
        <div key={i} style={mobileStyles.card}>
          <div style={mobileStyles.cardTopRow}>
            <span style={mobileStyles.name}>{p.name}</span>
            <span style={{ ...mobileStyles.badge, backgroundColor: '#fff7ed', color: '#f97316' }}>{p.avgPerDay}/day</span>
          </div>
          <div style={mobileStyles.metaRow}>
            <span style={mobileStyles.groupBadge}>{p.group}</span>
            <span style={mobileStyles.metaText}>{p.totalSold} sold total</span>
          </div>
        </div>
      ))}
    </div>
  );

  const MobileOverstockCards = () => (
    <div>
      {overstockedProducts.map((p, i) => (
        <div key={i} style={mobileStyles.card}>
          <div style={mobileStyles.cardTopRow}>
            <span style={mobileStyles.name}>{p.name}</span>
            <span style={{ ...mobileStyles.badge, backgroundColor: '#fef2f2', color: '#ef4444' }}>
              {p.daysOfSupply === Infinity ? '∞ days' : `${p.daysOfSupply} days`}
            </span>
          </div>
          <div style={mobileStyles.metaRow}>
            <span style={mobileStyles.groupBadge}>{p.group}</span>
            <span style={mobileStyles.metaText}>Stock: {p.stock}</span>
            <span style={mobileStyles.metaText}>
              {p.velocity > 0 ? `${p.velocity}/day` : <span style={{ color: '#ef4444' }}>no sales</span>}
            </span>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div>
      <div style={styles.header}>
        <div>
          <p style={styles.subtitle}>
            {days === 0 ? 'All time stock insights' : `Stock insights for the last ${days} days`}
          </p>
        </div>
        <PeriodSelector days={days} setDays={setDays} />
      </div>

      <div style={styles.cards}>
        {summaryCards.map(card => (
          <div key={card.label} style={{ ...styles.card, backgroundColor: card.bg }}>
            <p style={{ ...styles.cardValue, color: card.color }}>{card.value}</p>
            <p style={styles.cardLabel}>{card.label}</p>
          </div>
        ))}
      </div>

      <div style={{ ...styles.tabs, ...(isMobile ? { width: '100%', overflowX: 'auto' } : {}) }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            style={activeTab === t.key ? styles.tabActive : styles.tabInactive}>
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'velocity' && (
        <div>
          <div style={styles.sectionHeader}>
            <p style={styles.sectionSubtitle}>
              {days === 0
                ? 'All time units sold per product (daily rate unavailable for all-time)'
                : `Units sold per product over the last ${days} days`}
            </p>
   <div style={{ display: 'flex', gap: '8px' }}>
  <button onClick={exportVelocity} style={styles.exportBtn}>⬇ Export Excel</button>
  <button onClick={printVelocity} style={styles.exportBtn}>🖨️ Print</button>
</div>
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
                  <BarChart data={velocityData.slice(0, 15)} margin={{ top: 10, right: 20, left: 0, bottom: 60 }}>
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} angle={-35} textAnchor="end" interval={0} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', borderLeft: '1px solid #e2e8f0', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      labelStyle={{ color: '#1e293b', fontWeight: '600' }}
                    />
                    <Bar dataKey="totalSold" radius={[6, 6, 0, 0]} name="Units Sold">
                      {velocityData.slice(0, 15).map((_, i) => (
                        <Cell key={i} fill={i === 0 ? '#3b82f6' : i === 1 ? '#60a5fa' : i === 2 ? '#93c5fd' : '#dbeafe'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {isMobile ? <MobileVelocityCards /> : (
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
                        <tr key={i} style={styles.tr}>
                          <td style={{ ...styles.td, color: '#94a3b8', fontWeight: '600' }}>{i + 1}</td>
                          <td style={styles.tdName}>{p.name}</td>
                          <td style={styles.td}><span style={styles.groupBadge}>{p.group}</span></td>
                          <td style={styles.td}><span style={styles.soldValue}>{p.totalSold}</span></td>
                          <td style={{ ...styles.td, color: '#64748b' }}>{p.avgPerDay !== null ? `${p.avgPerDay}/day` : '—'}</td>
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
              )}
            </>
          )}
        </div>
      )}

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
                <input type="number" min="0.1" step="0.5" value={slowThreshold}
                  onChange={e => setSlowThreshold(Number(e.target.value))} style={styles.thresholdInput} />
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
          ) : isMobile ? <MobileSlowCards /> : (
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
                    <tr key={i} style={styles.tr}>
                      <td style={styles.tdName}>{p.name}</td>
                      <td style={styles.td}><span style={styles.groupBadge}>{p.group}</span></td>
                      <td style={styles.td}><span style={styles.slowValue}>{p.totalSold}</span></td>
                      <td style={{ ...styles.td, color: '#f97316', fontWeight: '600' }}>{p.avgPerDay}/day</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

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
                <input type="number" min="1" value={overstockDays}
                  onChange={e => setOverstockDays(Number(e.target.value))} style={styles.thresholdInput} />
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
          ) : isMobile ? <MobileOverstockCards /> : (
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
                    <tr key={i} style={styles.tr}>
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
