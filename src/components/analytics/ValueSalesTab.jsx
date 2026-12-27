import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { downloadSpreadsheet } from '../../utils/excel';
import printTable from '../../utils/printUtils';
import { computeProductSales, enrichWithMargins, computeBestSellers, computeLeastSellers, computeDeadStock, computeRevenueByGroup, computeTopRevenue, computeTotals, computeCapitalTiedUp } from '../../utils/analyticsUtils';
import { SALE_TYPES, mobileStyles, styles, PIE_COLORS } from './analyticsStyles';
import { PeriodSelector } from './PeriodSelector';

export function ValueSalesPage({ products, logs, days, setDays, isMobile }) {
  const [activeTab, setActiveTab] = useState('bestsellers');

  const saleLogs = logs.filter(l => SALE_TYPES.includes(l.transactionType));
  const periodLabel = days === 0 ? 'All time' : `${days}d`;

  const productSalesMap = computeProductSales(saleLogs, products);
  const enriched = enrichWithMargins(productSalesMap, products);

  const bestSellers = computeBestSellers(enriched);
  const leastSellers = computeLeastSellers(enriched);

  const deadStock = computeDeadStock(products, productSalesMap);

  const groupRevPie = computeRevenueByGroup(enriched);

  const topRevenue = computeTopRevenue(enriched);

  const { totalRevenue, totalUnitsSold } = computeTotals(enriched);

  const summaryCards = [
    { label: 'Total Revenue',  value: totalRevenue > 0 ? `₹${Math.round(totalRevenue).toLocaleString('en-IN')}` : '—', color: '#16a34a', bg: '#f0fdf4' },
    { label: 'Units Sold',     value: totalUnitsSold,   color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Dead Stock SKUs', value: deadStock.length, color: '#9333ea', bg: '#fdf4ff' },
    { label: 'Products Sold',  value: enriched.length,  color: '#f97316', bg: '#fff7ed' },
  ];

  const tabs = [
    { key: 'bestsellers', label: '🏆 Best Sellers' },
    { key: 'revenue',     label: `💰 Revenue` },
    { key: 'leastsold',   label: `📉 Least Sold` },
    { key: 'deadstock',   label: `💀 Dead Stock (${deadStock.length})` },
  ];

  const exportData = () => {
    const rows = bestSellers.map(p => ({
      'Product': p.name,
      'Group': p.group,
      [`Units Sold (${periodLabel})`]: p.totalUnits,
      [`Revenue (${periodLabel})`]: p.totalRevenue > 0 ? `₹${Math.round(p.totalRevenue)}` : '—',
      'Selling Price': p.sellingPrice > 0 ? `₹${p.sellingPrice}` : '—',
      'Cost Price':    p.costPrice    > 0 ? `₹${p.costPrice}`    : '—',
      'Avg Margin %':  p.avgMargin ?? '—',
    }));
    downloadSpreadsheet(rows, 'Value & Sales', 'value-sales.xlsx');
  };
  const printValueSales = () => {
  printTable({
    title: 'Value & Sales Report',
    subtitle: `${periodLabel} · Total revenue: ₹${Math.round(totalRevenue).toLocaleString('en-IN')} · ${totalUnitsSold} units sold`,
    columns: ['Product', 'Group', `Units Sold (${periodLabel})`, `Revenue (${periodLabel})`, 'Selling Price', 'Cost Price', 'Margin %'],
    rows: bestSellers.map(p => [
      p.name,
      p.group || '—',
      { value: p.totalUnits, style: 'color:#3b82f6;font-weight:700;' },
      p.totalRevenue > 0 ? { value: `₹${Math.round(p.totalRevenue).toLocaleString('en-IN')}`, style: 'color:#16a34a;font-weight:700;' } : '—',
      p.sellingPrice > 0 ? `₹${p.sellingPrice}` : '—',
      p.costPrice > 0 ? `₹${p.costPrice}` : '—',
      p.avgMargin ?? '—',
    ]),
    styles: { colWidths: ['22%', '13%', '14%', '17%', '13%', '13%', '8%'] },
  });
};

  const MobileBestSellerCards = () => (
    <div>
      {bestSellers.map((p, i) => (
        <div key={i} style={mobileStyles.card}>
          <div style={mobileStyles.cardTopRow}>
            <div>
              <span style={mobileStyles.rank}>#{i + 1}</span>
              <span style={mobileStyles.name}>{p.name}</span>
            </div>
            <span style={{ ...mobileStyles.badge, backgroundColor: '#eff6ff', color: '#3b82f6' }}>{p.totalUnits} units</span>
          </div>
          <div style={mobileStyles.metaRow}>
            <span style={mobileStyles.groupBadge}>{p.group}</span>
            {p.totalRevenue > 0 && <span style={{ ...mobileStyles.badge, backgroundColor: '#f0fdf4', color: '#16a34a' }}>₹{Math.round(p.totalRevenue).toLocaleString('en-IN')}</span>}
            {p.avgMargin && <span style={mobileStyles.metaText}>{p.avgMargin}% margin</span>}
          </div>
        </div>
      ))}
    </div>
  );

  const MobileRevenueCards = () => (
    <div>
      {topRevenue.filter(p => p.totalRevenue > 0).map((p, i) => (
        <div key={i} style={mobileStyles.card}>
          <div style={mobileStyles.cardTopRow}>
            <div>
              <span style={mobileStyles.rank}>#{i + 1}</span>
              <span style={mobileStyles.name}>{p.name}</span>
            </div>
            <span style={{ ...mobileStyles.badge, backgroundColor: '#f0fdf4', color: '#16a34a' }}>
              ₹{Math.round(p.totalRevenue).toLocaleString('en-IN')}
            </span>
          </div>
          <div style={mobileStyles.metaRow}>
            <span style={mobileStyles.groupBadge}>{p.group}</span>
            <span style={mobileStyles.metaText}>{p.totalUnits} units</span>
            {p.avgMargin && <span style={mobileStyles.metaText}>{p.avgMargin}% margin</span>}
          </div>
        </div>
      ))}
    </div>
  );

  const MobileLeastSoldCards = () => (
    <div>
      {leastSellers.map((p, i) => (
        <div key={i} style={mobileStyles.card}>
          <div style={mobileStyles.cardTopRow}>
            <span style={mobileStyles.name}>{p.name}</span>
            <span style={{ ...mobileStyles.badge, backgroundColor: '#fff7ed', color: '#f97316' }}>{p.totalUnits} units</span>
          </div>
          <div style={mobileStyles.metaRow}>
            <span style={mobileStyles.groupBadge}>{p.group}</span>
            {p.totalRevenue > 0 && <span style={mobileStyles.metaText}>₹{Math.round(p.totalRevenue).toLocaleString('en-IN')} revenue</span>}
          </div>
        </div>
      ))}
    </div>
  );

  const MobileDeadStockCards = () => (
    <div>
      {deadStock.map((p, i) => {
        const tied = computeCapitalTiedUp(p);
        return (
          <div key={i} style={mobileStyles.card}>
            <div style={mobileStyles.cardTopRow}>
              <span style={mobileStyles.name}>{p.name}</span>
              <span style={{ ...mobileStyles.badge, backgroundColor: '#fdf4ff', color: '#9333ea' }}>{p.stock} in stock</span>
            </div>
            <div style={mobileStyles.metaRow}>
              <span style={mobileStyles.groupBadge}>{p.group}</span>
              {tied != null && (
                <span style={mobileStyles.metaText}>
                  Tied-up: ₹{tied.toLocaleString('en-IN')}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div>
      <div style={styles.header}>
        <div>
          <p style={styles.subtitle}>
            {days === 0 ? 'All time sales & revenue' : `Sales & revenue for the last ${days} days`}
          </p>
        </div>
        <PeriodSelector days={days} setDays={setDays} />
      </div>

      <div style={styles.cards}>
        {summaryCards.map(card => (
          <div key={card.label} style={{ ...styles.card, backgroundColor: card.bg }}>
            <p style={{ ...styles.cardValue, color: card.color, fontSize: card.label === 'Total Revenue' ? '22px' : '32px' }}>
              {card.value}
            </p>
            <p style={styles.cardLabel}>{card.label}</p>
          </div>
        ))}
      </div>

      {groupRevPie.length > 0 && (
        <div style={{ ...styles.chartWrapper, marginBottom: '20px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '2px' }}>Revenue by Group</h3>
          <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '12px' }}>Share of total revenue per product group</p>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={groupRevPie}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={isMobile ? 70 : 85}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {groupRevPie.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v) => [`₹${v.toLocaleString('en-IN')}`, 'Revenue']}
                contentStyle={{ borderRadius: '8px', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', borderLeft: '1px solid #e2e8f0', fontSize: '12px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      <div style={{ ...styles.tabs, ...(isMobile ? { width: '100%', overflowX: 'auto' } : {}) }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            style={activeTab === t.key ? styles.tabActive : styles.tabInactive}>
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'bestsellers' && (
        <div>
          <div style={styles.sectionHeader}>
            <p style={styles.sectionSubtitle}>
              Products ranked by units sold — {periodLabel}
            </p>
           <div style={{ display: 'flex', gap: '8px' }}>
  <button onClick={exportData} style={styles.exportBtn}>⬇ Export Excel</button>
  <button onClick={printValueSales} style={styles.exportBtn}>🖨️ Print</button>
</div>
          </div>
          {bestSellers.length === 0 ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyTitle}>No sales recorded yet</p>
              <p style={styles.emptySubtitle}>Record a Sale transaction to see best sellers</p>
            </div>
          ) : (
            <>
              <div style={styles.chartWrapper}>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={bestSellers.slice(0, 12)} margin={{ top: 10, right: 20, left: 0, bottom: 60 }}>
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} angle={-35} textAnchor="end" interval={0} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', borderLeft: '1px solid #e2e8f0', borderRadius: '8px' }}
                      formatter={(v) => [`${v} units`, 'Sold']}
                    />
                    <Bar dataKey="totalUnits" radius={[6, 6, 0, 0]} name="Units Sold">
                      {bestSellers.slice(0, 12).map((_, i) => (
                        <Cell key={i} fill={i === 0 ? '#3b82f6' : i === 1 ? '#60a5fa' : i === 2 ? '#93c5fd' : '#dbeafe'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {isMobile ? <MobileBestSellerCards /> : (
                <div style={styles.tableWrapper}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        {['#', 'Product', 'Group', `Units Sold (${periodLabel})`, `Revenue (${periodLabel})`, 'Margin %'].map(h => (
                          <th key={h} style={styles.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {bestSellers.map((p, i) => (
                        <tr key={i} style={styles.tr}>
                          <td style={{ ...styles.td, color: '#94a3b8', fontWeight: '600' }}>{i + 1}</td>
                          <td style={styles.tdName}>{p.name}</td>
                          <td style={styles.td}><span style={styles.groupBadge}>{p.group}</span></td>
                          <td style={styles.td}><span style={styles.soldValue}>{p.totalUnits}</span></td>
                          <td style={styles.td}>
                            {p.totalRevenue > 0
                              ? <span style={styles.revenueValue}>₹{Math.round(p.totalRevenue).toLocaleString('en-IN')}</span>
                              : <span style={{ color: '#cbd5e1' }}>—</span>}
                          </td>
                          <td style={{ ...styles.td, color: '#64748b' }}>{p.avgMargin ? `${p.avgMargin}%` : '—'}</td>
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

      {activeTab === 'revenue' && (
        <div>
          <div style={styles.sectionHeader}>
            <p style={styles.sectionSubtitle}>
              Products ranked by revenue generated — {periodLabel}
            </p>
<div style={{ display: 'flex', gap: '8px' }}>
  <button onClick={exportData} style={styles.exportBtn}>⬇ Export Excel</button>
  <button onClick={printValueSales} style={styles.exportBtn}>🖨️ Print</button>
</div>          </div>
          {topRevenue.filter(p => p.totalRevenue > 0).length === 0 ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyTitle}>No revenue data</p>
              <p style={styles.emptySubtitle}>Add selling prices to products to track revenue</p>
            </div>
          ) : (
            <>
              <div style={styles.chartWrapper}>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={topRevenue.filter(p => p.totalRevenue > 0).slice(0, 12)} margin={{ top: 10, right: 20, left: 10, bottom: 60 }}>
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} angle={-35} textAnchor="end" interval={0} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={v => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', borderLeft: '1px solid #e2e8f0', borderRadius: '8px' }}
                      formatter={(v) => [`₹${Math.round(v).toLocaleString('en-IN')}`, 'Revenue']}
                    />
                    <Bar dataKey="totalRevenue" radius={[6, 6, 0, 0]} name="Revenue">
                      {topRevenue.slice(0, 12).map((_, i) => (
                        <Cell key={i} fill={i === 0 ? '#16a34a' : i === 1 ? '#22c55e' : i === 2 ? '#4ade80' : '#bbf7d0'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {isMobile ? <MobileRevenueCards /> : (
                <div style={styles.tableWrapper}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        {['#', 'Product', 'Group', `Revenue (${periodLabel})`, 'Units Sold', 'Selling Price', 'Margin %'].map(h => (
                          <th key={h} style={styles.th}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {topRevenue.filter(p => p.totalRevenue > 0).map((p, i) => (
                        <tr key={i} style={styles.tr}>
                          <td style={{ ...styles.td, color: '#94a3b8', fontWeight: '600' }}>{i + 1}</td>
                          <td style={styles.tdName}>{p.name}</td>
                          <td style={styles.td}><span style={styles.groupBadge}>{p.group}</span></td>
                          <td style={styles.td}><span style={styles.revenueValue}>₹{Math.round(p.totalRevenue).toLocaleString('en-IN')}</span></td>
                          <td style={{ ...styles.td, color: '#64748b' }}>{p.totalUnits}</td>
                          <td style={{ ...styles.td, color: '#64748b' }}>{p.sellingPrice > 0 ? `₹${p.sellingPrice}` : '—'}</td>
                          <td style={{ ...styles.td, color: p.avgMargin ? '#16a34a' : '#94a3b8', fontWeight: '600' }}>
                            {p.avgMargin ? `${p.avgMargin}%` : '—'}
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

      {activeTab === 'leastsold' && (
        <div>
          <div style={styles.sectionHeader}>
            <p style={styles.sectionSubtitle}>
              Products with fewest units sold — {periodLabel} (excludes zero-sales products, see Dead Stock)
            </p>
          </div>
          {leastSellers.length === 0 ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyTitle}>No sales data</p>
              <p style={styles.emptySubtitle}>Record transactions to see least sold products</p>
            </div>
          ) : isMobile ? <MobileLeastSoldCards /> : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {['Product', 'Group', `Units Sold (${periodLabel})`, `Revenue (${periodLabel})`].map(h => (
                      <th key={h} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {leastSellers.map((p, i) => (
                    <tr key={i} style={styles.tr}>
                      <td style={styles.tdName}>{p.name}</td>
                      <td style={styles.td}><span style={styles.groupBadge}>{p.group}</span></td>
                      <td style={styles.td}><span style={styles.slowValue}>{p.totalUnits}</span></td>
                      <td style={styles.td}>
                        {p.totalRevenue > 0
                          ? <span style={styles.revenueValue}>₹{Math.round(p.totalRevenue).toLocaleString('en-IN')}</span>
                          : <span style={{ color: '#cbd5e1' }}>—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'deadstock' && (
        <div>
          <div style={styles.sectionHeader}>
            <p style={styles.sectionSubtitle}>
              {days === 0
                ? 'Products with stock on hand but zero sales ever recorded'
                : `Products with stock on hand but zero sales in the last ${days} days`}
            </p>
          </div>
          {deadStock.length === 0 ? (
            <div style={styles.emptyState}>
              <p style={styles.emptyTitle}>No dead stock</p>
              <p style={styles.emptySubtitle}>Every product with stock has at least one sale in this period 🎉</p>
            </div>
          ) : isMobile ? <MobileDeadStockCards /> : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {['Product', 'Group', 'Stock on Hand', 'Cost Price', 'Capital Tied Up'].map(h => (
                      <th key={h} style={styles.th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {deadStock.map((p, i) => {
                    const tied = computeCapitalTiedUp(p);
                    return (
                      <tr key={i} style={styles.tr}>
                        <td style={styles.tdName}>{p.name}</td>
                        <td style={styles.td}><span style={styles.groupBadge}>{p.group}</span></td>
                        <td style={{ ...styles.td, fontWeight: '600', color: '#1e293b' }}>{p.stock}</td>
                        <td style={{ ...styles.td, color: '#64748b' }}>{p.costPrice > 0 ? `₹${p.costPrice}` : '—'}</td>
                        <td style={styles.td}>
                          {tied != null
                            ? <span style={styles.deadValue}>₹{tied.toLocaleString('en-IN')}</span>
                            : <span style={{ color: '#cbd5e1' }}>—</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
