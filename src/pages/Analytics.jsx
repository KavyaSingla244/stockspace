import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, where, Timestamp, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { styles } from '../components/analytics/analyticsStyles';
import { InventoryPage } from '../components/analytics/InventoryTab';
import { ValueSalesPage } from '../components/analytics/ValueSalesTab';

export default function Analytics() {
  const { orgId } = useAuth();
  const [products, setProducts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [days, setDays] = useState(30);
  const [activePage, setActivePage] = useState('inventory');
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 640);

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  useEffect(() => {
    if (!orgId) return;
    return onSnapshot(
      query(collection(db, 'products'), where('orgId', '==', orgId)),
      snap => setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );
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
        limit(2000)
      );
    } else {
      const since = Timestamp.fromDate(new Date(Date.now() - days * 24 * 60 * 60 * 1000));
      q = query(
        collection(db, 'activityLog'),
        where('orgId', '==', orgId),
        where('transactionType', 'in', ['sale', 'writeoff']),
        where('timestamp', '>=', since),
        orderBy('timestamp', 'desc')
      );
    }
    return onSnapshot(q, snap => setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [orgId, days]);

  const pages = [
    { key: 'inventory', label: '📦 Inventory & Stock' },
    { key: 'valuesales', label: '💰 Value & Sales' },
  ];

  return (
    <div>
      <div style={{ marginBottom: '4px' }}>
        <h1 style={styles.title}>Analytics</h1>
      </div>

      <div style={{ ...styles.pageTabs, ...(isMobile ? { overflowX: 'auto' } : {}) }}>
        {pages.map(p => (
          <button
            key={p.key}
            onClick={() => setActivePage(p.key)}
            style={activePage === p.key ? styles.pageTabActive : styles.pageTabInactive}
          >
            {p.label}
          </button>
        ))}
      </div>

      {activePage === 'inventory' && (
        <InventoryPage
          products={products}
          logs={logs}
          days={days}
          setDays={setDays}
          isMobile={isMobile}
        />
      )}
      {activePage === 'valuesales' && (
        <ValueSalesPage
          products={products}
          logs={logs}
          days={days}
          setDays={setDays}
          isMobile={isMobile}
        />
      )}
    </div>
  );
}
