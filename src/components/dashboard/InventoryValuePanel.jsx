import { useState } from 'react';

export function InventoryValuePanel({ totalValue, groupBreakdown, topValueProducts, productsWithCost, totalProducts }) {
  const [tab, setTab] = useState('groups');
  const maxGroupValue = groupBreakdown[0]?.value || 1;
  const maxProductValue = topValueProducts[0]?.totalValue || 1;

  if (totalValue === 0) {
    return (
      <div style={ivpStyles.emptyBox}>
        <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>💰</span>
        <p style={{ fontSize: '13px', color: '#94a3b8', margin: 0 }}>
          Add cost prices to products to see inventory value breakdown
        </p>
      </div>
    );
  }

  return (
    <div style={ivpStyles.panel}>
      <div style={ivpStyles.header}>
        <div>
          <h3 style={ivpStyles.title}>Inventory Value</h3>
          <p style={ivpStyles.subtitle}>
            <span style={ivpStyles.totalValueBig}>₹{totalValue.toLocaleString('en-IN')}</span>
            <span style={ivpStyles.pricedCount}> · {productsWithCost.length} of {totalProducts} products priced</span>
          </p>
        </div>
        <div style={ivpStyles.tabs}>
          <button onClick={() => setTab('groups')} style={tab === 'groups' ? ivpStyles.tabActive : ivpStyles.tabInactive}>By group</button>
          <button onClick={() => setTab('products')} style={tab === 'products' ? ivpStyles.tabActive : ivpStyles.tabInactive}>Top items</button>
        </div>
      </div>

      {tab === 'groups' && (
        <div>
          {groupBreakdown.length === 0 ? (
            <div style={{ color: '#94a3b8', fontSize: '13px', padding: '16px 0' }}>No group data yet</div>
          ) : (
            groupBreakdown.map(({ group, value }) => {
              const pct = Math.round((value / totalValue) * 100);
              const barW = Math.max(2, Math.round((value / maxGroupValue) * 100));
              return (
                <div key={group} style={ivpStyles.groupRow}>
                  <div style={ivpStyles.groupLabelRow}>
                    <span style={ivpStyles.groupName}>{group}</span>
                    <span style={ivpStyles.groupValue}>₹{value.toLocaleString('en-IN')}</span>
                    <span style={ivpStyles.groupPct}>{pct}%</span>
                  </div>
                  <div style={ivpStyles.barTrack}>
                    <div style={{ ...ivpStyles.barFill, width: `${barW}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'products' && (
        <div>
          {topValueProducts.length === 0 ? (
            <div style={{ color: '#94a3b8', fontSize: '13px', padding: '16px 0' }}>No priced products yet</div>
          ) : (
            topValueProducts.map((p, i) => {
              const barW = Math.max(2, Math.round((p.totalValue / maxProductValue) * 100));
              return (
                <div key={p.id} style={ivpStyles.productRow}>
                  <div style={ivpStyles.productRankBadge}>{i + 1}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={ivpStyles.productLabelRow}>
                      <span style={ivpStyles.productName}>{p.name}</span>
                      <span style={ivpStyles.productValue}>₹{p.totalValue.toLocaleString('en-IN')}</span>
                    </div>
                    <div style={ivpStyles.productMeta}>
                      {p.stock} units × ₹{p.costPrice.toLocaleString('en-IN')}
                      <span style={ivpStyles.groupTag}>{p.group}</span>
                    </div>
                    <div style={ivpStyles.barTrack}>
                      <div style={{ ...ivpStyles.barFillProduct, width: `${barW}%` }} />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export const ivpStyles = {
  panel: { background: '#ffffff', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', borderLeft: '4px solid #8b5cf6', borderRadius: '14px', padding: '20px 22px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' },
  emptyBox: { background: '#ffffff', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', borderLeft: '4px solid #8b5cf6', borderRadius: '14px', padding: '32px 22px', textAlign: 'center', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' },
  title: { fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' },
  subtitle: { fontSize: '13px', display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '4px' },
  totalValueBig: { fontSize: '22px', fontWeight: '800', color: '#8b5cf6', letterSpacing: '-0.02em' },
  pricedCount: { fontSize: '12px', color: '#94a3b8' },
  tabs: { display: 'flex', gap: '4px', background: '#f1f5f9', borderRadius: '8px', padding: '3px' },
  tabActive: { padding: '5px 14px', borderRadius: '6px', border: 'none', backgroundColor: '#ffffff', color: '#0f172a', fontSize: '12px', fontWeight: '700', cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' },
  tabInactive: { padding: '5px 14px', borderRadius: '6px', border: 'none', backgroundColor: 'transparent', color: '#64748b', fontSize: '12px', fontWeight: '500', cursor: 'pointer' },
  groupRow: { marginBottom: '12px' },
  groupLabelRow: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px' },
  groupName: { fontSize: '13px', fontWeight: '600', color: '#1e293b', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  groupValue: { fontSize: '13px', fontWeight: '700', color: '#8b5cf6', flexShrink: 0 },
  groupPct: { fontSize: '11px', color: '#94a3b8', minWidth: '32px', textAlign: 'right', flexShrink: 0 },
  barTrack: { height: '6px', background: '#f1f5f9', borderRadius: '99px', overflow: 'hidden' },
  barFill: { height: '100%', background: 'linear-gradient(to right, #c4b5fd, #8b5cf6)', borderRadius: '99px', transition: 'width 0.4s ease' },
  barFillProduct: { height: '100%', background: 'linear-gradient(to right, #a5b4fc, #6366f1)', borderRadius: '99px', transition: 'width 0.4s ease' },
  productRow: { display: 'flex', gap: '10px', marginBottom: '14px', alignItems: 'flex-start' },
  productRankBadge: { width: '22px', height: '22px', borderRadius: '50%', background: '#f5f3ff', color: '#8b5cf6', fontSize: '11px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '1px' },
  productLabelRow: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' },
  productName: { fontSize: '13px', fontWeight: '600', color: '#1e293b', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  productValue: { fontSize: '13px', fontWeight: '700', color: '#6366f1', flexShrink: 0 },
  productMeta: { fontSize: '11px', color: '#94a3b8', marginBottom: '5px', display: 'flex', alignItems: 'center', gap: '6px' },
  groupTag: { background: '#eff6ff', color: '#3b82f6', padding: '1px 6px', borderRadius: '10px', fontSize: '10px', fontWeight: '600' },
};
