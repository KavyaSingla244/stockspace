import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, where, limit, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Link } from 'react-router-dom';
import { DemandForecastPanel } from '../components/dashboard/DemandForecastPanel';
import { StatCard, MiniActivityRow, LowStockRow } from '../components/dashboard/Widgets';
import { InventoryValuePanel } from '../components/dashboard/InventoryValuePanel';
// ── Demand Forecast Panel ─────────────────────────────────────────────────────

// ── Main Dashboard ─────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { orgId, currentUser } = useAuth();
  const [products, setProducts]   = useState([]);
  const [todayLogs, setTodayLogs] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [isMobile, setIsMobile]   = useState(() => window.innerWidth < 768);

  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', h);
    return () => window.removeEventListener('resize', h);
  }, []);

  // Live products
  useEffect(() => {
    if (!orgId) return;
    const q = query(collection(db, 'products'), where('orgId', '==', orgId));
    return onSnapshot(q, snap => {
      setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [orgId]);

  // Today's activity (live)
  useEffect(() => {
    if (!orgId) return;
    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
    const q = query(
      collection(db, 'activityLog'),
      where('orgId', '==', orgId),
      where('timestamp', '>=', Timestamp.fromDate(startOfDay)),
      orderBy('timestamp', 'desc'),
      limit(20)
    );
    return onSnapshot(q, snap => setTodayLogs(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [orgId]);

  // Recent 10 logs for activity feed
  useEffect(() => {
    if (!orgId) return;
    const q = query(
      collection(db, 'activityLog'),
      where('orgId', '==', orgId),
      orderBy('timestamp', 'desc'),
      limit(10)
    );
    return onSnapshot(q, snap => setRecentLogs(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [orgId]);

  // 7-day sales chart
  useEffect(() => {
    if (!orgId) return;
    const fetchChart = async () => {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        days.push({ date: d, label: d.toLocaleDateString('en-IN', { weekday: 'short' }) });
      }
      const start = new Date(days[0].date); start.setHours(0, 0, 0, 0);
      const q = query(
        collection(db, 'activityLog'),
        where('orgId', '==', orgId),
        where('timestamp', '>=', Timestamp.fromDate(start)),
        where('transactionType', '==', 'sale'),
        orderBy('timestamp', 'asc')
      );
      const snap = await getDocs(q);
      const counts = {};
      snap.docs.forEach(d => {
        const date = d.data().timestamp?.toDate();
        if (!date) return;
        const key = date.toLocaleDateString('en-IN', { weekday: 'short' });
        counts[key] = (counts[key] || 0) + Math.abs(d.data().delta || 0);
      });
      setChartData(days.map(d => ({ label: d.label, sales: counts[d.label] || 0 })));
    };
    fetchChart();
  }, [orgId]);

  const isLow = p => p.minStock != null ? p.stock < p.minStock : p.stock < p.moq;
  const lowStockProducts = products.filter(isLow).sort((a, b) => a.stock - b.stock);
  const productsWithCost = products.filter(p => p.costPrice != null && p.costPrice > 0);
  const totalValue = products.reduce((sum, p) => sum + (p.stock * (p.costPrice || 0)), 0);
  const todaySales = todayLogs.filter(l => l.transactionType === 'sale').reduce((s, l) => s + Math.abs(l.delta || 0), 0);
  const todayTxns = todayLogs.filter(l => !['created', 'delete'].includes(l.transactionType)).length;
  const outOfStock = products.filter(p => p.stock === 0).length;

  const valueByGroup = {};
  productsWithCost.forEach(p => {
    const val = p.stock * p.costPrice;
    valueByGroup[p.group] = (valueByGroup[p.group] || 0) + val;
  });
  const groupBreakdown = Object.entries(valueByGroup)
    .map(([group, value]) => ({ group, value }))
    .sort((a, b) => b.value - a.value);

  const topValueProducts = productsWithCost
    .map(p => ({ ...p, totalValue: p.stock * p.costPrice }))
    .sort((a, b) => b.totalValue - a.totalValue)
    .slice(0, 5);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const displayName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'there';

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div style={{ textAlign: 'center', color: '#94a3b8' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>📦</div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: '32px' }}>

      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: isMobile ? '22px' : '26px', fontWeight: '800', color: '#0f172a', marginBottom: '4px', letterSpacing: '-0.02em' }}>
          {greeting}, {displayName} 👋
        </h1>
        <p style={{ fontSize: '14px', color: '#64748b' }}>
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          {lowStockProducts.length > 0 && (
            <Link to="/stock" style={{ textDecoration: 'none' }}>
              <span style={{ marginLeft: '10px', background: '#fef2f2', color: '#dc2626', padding: '2px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', border: '1px solid #fecaca', cursor: 'pointer' }}>
                🚨 {lowStockProducts.length} low stock
              </span>
            </Link>
          )}
        </p>
      </div>

      {/* Stat cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3, 1fr)',
        gap: '16px',
        marginBottom: '28px',
      }}>
        <StatCard icon="📦" label="Total Products" value={products.length} sub="in inventory" color="#3b82f6" bg="#eff6ff" to="/stock" />
        <StatCard icon="🚨" label="Low Stock" value={lowStockProducts.length} sub={outOfStock > 0 ? `${outOfStock} out of stock` : 'needs attention'} color="#ef4444" bg="#fef2f2" to="/stock" />
        <StatCard icon="📈" label="Units Sold Today" value={todaySales} sub={`${todayTxns} transactions`} color="#16a34a" bg="#f0fdf4" to="/log" />
      </div>

      {/* ← NEW: Demand Forecast panel */}
      {products.length > 0 && (
        <DemandForecastPanel
          products={products}
          lowStockProducts={lowStockProducts}
          orgId={orgId}
          isMobile={isMobile}
        />
      )}

      {/* Inventory Value expanded panel */}
      <div style={{ marginBottom: '28px' }}>
        <InventoryValuePanel
          totalValue={totalValue}
          groupBreakdown={groupBreakdown}
          topValueProducts={topValueProducts}
          productsWithCost={productsWithCost}
          totalProducts={products.length}
          isMobile={isMobile}
        />
      </div>

      {/* Sales activity label */}
      <div style={{ marginBottom: '8px' }}>
        <h2 style={{ fontSize: '13px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '12px' }}>
          📈 Sales Activity
        </h2>
      </div>

      {/* Main grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
        gap: '20px',
        marginBottom: '20px',
      }}>
        {/* Sales chart */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '2px' }}>Sales — Last 7 Days</h3>
              <p style={{ fontSize: '12px', color: '#94a3b8' }}>Units sold per day</p>
            </div>
            <Link to="/analytics" style={{ fontSize: '12px', color: '#3b82f6', textDecoration: 'none', fontWeight: '600' }}>Full analytics →</Link>
          </div>
          {chartData.every(d => d.sales === 0) ? (
            <div style={{ height: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '13px', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '28px' }}>📊</span>
              No sales recorded this week
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                  formatter={(v) => [`${v} units`, 'Sales']}
                />
                {chartData.map((entry, i) => (
                  <Bar key={i} dataKey="sales" radius={[4, 4, 0, 0]}>
                    {chartData.map((e, idx) => (
                      <Cell key={idx} fill={e.label === chartData[chartData.length - 1].label ? '#3b82f6' : '#bfdbfe'} />
                    ))}
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Low stock panel */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '2px' }}>Low Stock Alerts</h3>
              <p style={{ fontSize: '12px', color: '#94a3b8' }}>Items needing restock</p>
            </div>
            <Link to="/stock" style={{ fontSize: '12px', color: '#3b82f6', textDecoration: 'none', fontWeight: '600' }}>Manage →</Link>
          </div>
          <div style={{ maxHeight: '220px', overflowY: 'auto' }}>
            {lowStockProducts.length === 0 ? (
              <div style={{ padding: '40px 0', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
                <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>✅</span>
                All stock levels look good!
              </div>
            ) : (
              lowStockProducts.slice(0, 8).map(p => <LowStockRow key={p.id} product={p} />)
            )}
          </div>
          {lowStockProducts.length > 8 && (
            <Link to="/stock" style={{ fontSize: '12px', color: '#3b82f6', display: 'block', textAlign: 'center', marginTop: '8px', textDecoration: 'none', fontWeight: '600' }}>
              +{lowStockProducts.length - 8} more →
            </Link>
          )}
        </div>
      </div>

      {/* Today's activity feed */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '2px' }}>Recent Activity</h3>
            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Latest transactions across your inventory</p>
          </div>
          <Link to="/log" style={{ fontSize: '12px', color: '#3b82f6', textDecoration: 'none', fontWeight: '600' }}>Full log →</Link>
        </div>
        {recentLogs.length === 0 ? (
          <div style={{ padding: '40px 0', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
            <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>🕓</span>
            No activity yet — start logging transactions
          </div>
        ) : (
          <div>{recentLogs.map(log => <MiniActivityRow key={log.id} log={log} />)}</div>
        )}
      </div>
    </div>
  );
}
