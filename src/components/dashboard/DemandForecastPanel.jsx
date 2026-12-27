import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchOrgSalesHistory, getForecastForProduct } from '../../utils/forecastUtils';

export function DemandForecastPanel({ products, lowStockProducts, orgId }) {
  const [forecasts, setForecasts]         = useState({});
  const [loading, setLoading]             = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState(null);

  // Refs hold latest values so the callback never needs them as deps.
  const productsRef       = useRef(products);
  const lowStockRef       = useRef(lowStockProducts);
  const hasFetchedRef     = useRef(false);

  useEffect(() => { productsRef.current = products; },       [products]);
  useEffect(() => { lowStockRef.current = lowStockProducts; }, [lowStockProducts]);

  const runForecasts = useCallback(async (forceFresh = false) => {
    const currentProducts  = productsRef.current;
    const currentLowStock  = lowStockRef.current;
    if (!orgId || currentProducts.length === 0) return;
    setLoading(true);


    try {
      const salesHistory = await fetchOrgSalesHistory(orgId);

      const lowStockIds = new Set(currentLowStock.map(p => p.id));
      const topSellers = Object.entries(salesHistory)
        .filter(([id]) => !lowStockIds.has(id))
        .sort((a, b) => b[1].length - a[1].length)
        .slice(0, 3)
        .map(([id]) => currentProducts.find(p => p.id === id))
        .filter(Boolean);

      const toForecast = [...currentLowStock.slice(0, 5), ...topSellers];
      if (toForecast.length === 0) { setLoading(false); return; }

      const results = await Promise.allSettled(
        toForecast.map(p => getForecastForProduct(p, salesHistory, orgId, forceFresh))
      );

      const map = {};
      toForecast.forEach((p, i) => {
        if (results[i].status === 'fulfilled') map[p.id] = { product: p, forecast: results[i].value };
      });
      setForecasts(map);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error('Forecast batch error:', err);
    } finally {
      setLoading(false);
    }
  }, [orgId]); // ← orgId only; products accessed via ref

  // Auto-run once when orgId is ready and products have loaded.
  useEffect(() => {
    if (!orgId || products.length === 0 || hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    runForecasts();
  }, [orgId, products.length, runForecasts]);

  const entries = Object.values(forecasts).sort((a, b) => {
  const da = a.forecast.daysUntilStockout ?? 9999;
  const db = b.forecast.daysUntilStockout ?? 9999;
  return da - db;
});

  // --- rest of the render is identical, copy from the previous version below this line ---

  const getDaysColor = (days) => {
    if (days === null || days === undefined) return '#94a3b8';
    if (days <= 3)  return '#dc2626';
    if (days <= 7)  return '#f97316';
    if (days <= 14) return '#ca8a04';
    return '#16a34a';
  };

  const getDaysBg = (days) => {
    if (days === null || days === undefined) return '#f8fafc';
    if (days <= 3)  return '#fef2f2';
    if (days <= 7)  return '#fff7ed';
    if (days <= 14) return '#fefce8';
    return '#f0fdf4';
  };

  const getDaysLabel = (days) => {
    if (days === null || days === undefined) return 'No data';
    if (days === 999) return 'Not selling';
    if (days <= 0) return 'Stockout now';
    return `~${days} days left`;
  };

  const confidenceDot = (conf) => {
    const colors = { high: '#16a34a', medium: '#ca8a04', low: '#94a3b8' };
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: colors[conf] || '#94a3b8' }}>
        <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: colors[conf] || '#94a3b8', display: 'inline-block', flexShrink: 0 }} />
        {conf} confidence
      </span>
    );
  };

  const hasEntries = entries.length > 0;

  return (
    <div style={fpStyles.panel}>
      {/* Header */}
      <div style={fpStyles.header}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
            <h3 style={fpStyles.title}>🤖 Demand Forecast</h3>
            <span style={fpStyles.geminiTag}>Gemini</span>
          </div>
          <p style={fpStyles.subtitle}>
            AI-powered stockout predictions · cached 24h
            {lastRefreshed && !loading && (
              <span style={{ marginLeft: '6px', color: '#94a3b8' }}>
                · last run {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => runForecasts(true)}
          disabled={loading}
          style={loading ? fpStyles.refreshBtnDisabled : fpStyles.refreshBtn}
          title="Force refresh — bypasses 24h cache"
        >
          {loading ? '...' : '↺ Refresh'}
        </button>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div>
          {[1, 2, 3].map(i => (
            <div key={i} style={fpStyles.skeletonRow}>
              <div style={{ ...fpStyles.skeletonBlock, width: '40%' }} />
              <div style={{ ...fpStyles.skeletonBlock, width: '18%' }} />
              <div style={{ ...fpStyles.skeletonBlock, width: '22%' }} />
            </div>
          ))}
          <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '8px', textAlign: 'center' }}>
            Asking Gemini for uncached products…
          </p>
        </div>
      )}

      {/* Empty state */}
      {!loading && !hasEntries && (
        <div style={fpStyles.emptyState}>
          <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>📊</span>
          <p style={{ fontSize: '13px', color: '#94a3b8', margin: 0 }}>
            Record at least 3 sales transactions to unlock demand forecasting.
          </p>
        </div>
      )}

      {/* Forecast rows */}
      {!loading && entries.map(({ product, forecast }) => {
        const days = forecast.daysUntilStockout;
        const daysColor = getDaysColor(days);
        const daysBg = getDaysBg(days);

      return (
  <div key={product.id} style={fpStyles.row}>
    <div style={fpStyles.rowLeft}>
      <div style={fpStyles.productName}>{product.name}</div>
      <div style={fpStyles.rowMeta}>
        <span style={fpStyles.metaChip}>📦 Stock: {product.stock}</span>
        {forecast.avgDailyConsumption > 0 && (
          <span style={fpStyles.metaChip}>
            📉 avg {Number(forecast.avgDailyConsumption).toFixed(1)} units/day
          </span>
        )}
        {confidenceDot(forecast.confidence)}
        {forecast.fromCache && (
          <span style={fpStyles.cachedBadge}>⚡ cached</span>
        )}
      </div>
      {forecast.reason && (
        <div style={fpStyles.reason}>💬 {forecast.reason}</div>
      )}
    </div>

    <div style={fpStyles.rowRight}>
      <span style={{
        ...fpStyles.daysBadge,
        color: daysColor,
        backgroundColor: daysBg,
        borderColor: daysColor,
      }}>
        {getDaysLabel(days)}
      </span>
      {forecast.recommendedOrderQty && (
        <span style={fpStyles.orderBadge}>
          🛒 Order {forecast.recommendedOrderQty} units
        </span>
      )}
    </div>
  </div>
);
      })}
    </div>
  );
}

export const fpStyles = {
  panel: {
    background: '#ffffff',
    borderTop: '1px solid #e2e8f0',
    borderRight: '1px solid #e2e8f0',
    borderBottom: '1px solid #e2e8f0',
    borderLeft: '4px solid #6366f1',
    borderRadius: '14px',
    padding: '24px 26px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
    marginBottom: '28px',
  },
  header: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'flex-start', marginBottom: '20px', gap: '12px',
  },
  title: { fontSize: '17px', fontWeight: '800', color: '#0f172a', margin: 0 },
  geminiTag: {
    fontSize: '11px', fontWeight: '700', color: '#6366f1',
    backgroundColor: '#eef2ff', padding: '3px 10px',
    borderRadius: '20px', border: '1px solid #c7d2fe',
    letterSpacing: '0.04em',
  },
  subtitle: { fontSize: '13px', color: '#64748b', margin: 0 },
  refreshBtn: {
    padding: '8px 18px', border: '1.5px solid #e2e8f0',
    borderRadius: '8px', backgroundColor: '#ffffff',
    color: '#475569', fontSize: '13px', fontWeight: '600',
    cursor: 'pointer', flexShrink: 0,
  },
  refreshBtnDisabled: {
    padding: '8px 18px', border: '1.5px solid #e2e8f0',
    borderRadius: '8px', backgroundColor: '#f8fafc',
    color: '#94a3b8', fontSize: '13px', cursor: 'not-allowed', flexShrink: 0,
  },
  skeletonRow: {
    display: 'flex', gap: '10px', alignItems: 'center',
    padding: '16px 0', borderBottom: '1px solid #f1f5f9',
  },
  skeletonBlock: {
    height: '16px', borderRadius: '6px',
    backgroundColor: '#f1f5f9',
  },
  emptyState: {
    textAlign: 'center', padding: '40px 0', color: '#94a3b8',
  },
  row: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'flex-start', gap: '16px',
    padding: '16px 0', borderBottom: '1px solid #f1f5f9',
    flexWrap: 'wrap',
  },
  rowLeft: { flex: 1, minWidth: 0 },
  rowRight: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'flex-end', gap: '8px', flexShrink: 0,
  },
  productName: {
    fontSize: '16px', fontWeight: '700', color: '#1e293b',
    marginBottom: '6px', overflow: 'hidden',
    textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  rowMeta: {
    display: 'flex', alignItems: 'center',
    gap: '8px', flexWrap: 'wrap', marginBottom: '4px',
  },
  metaChip: {
    fontSize: '12px', color: '#475569',
    backgroundColor: '#f8fafc', border: '1px solid #e2e8f0',
    padding: '3px 10px', borderRadius: '20px', fontWeight: '500',
  },
  cachedBadge: {
    fontSize: '11px', color: '#94a3b8',
    backgroundColor: '#f8fafc', border: '1px solid #e2e8f0',
    padding: '2px 8px', borderRadius: '20px',
  },
  reason: {
    fontSize: '12px', color: '#64748b', fontStyle: 'italic', marginTop: '3px',
  },
  daysBadge: {
    fontSize: '14px', fontWeight: '800',
    padding: '6px 16px', borderRadius: '20px',
    border: '2px solid currentColor', whiteSpace: 'nowrap',
    letterSpacing: '-0.01em',
  },
  orderBadge: {
    fontSize: '13px', fontWeight: '700',
    color: '#6366f1', backgroundColor: '#eef2ff',
    padding: '5px 14px', borderRadius: '20px',
    border: '1.5px solid #c7d2fe', whiteSpace: 'nowrap',
  },
};
// ─────────────────────────────────────────────────────────────────────────────
