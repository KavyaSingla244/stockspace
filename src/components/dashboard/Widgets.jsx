import { TRANSACTION_TYPES } from '../../utils/stockUtils';
import { Link } from 'react-router-dom';

export function StatCard({ icon, label, value, sub, color = '#64748b', bg = '#f8fafc', to }) {
  const inner = (
    <div style={{
      background: '#ffffff',
      borderTop: '1px solid #e2e8f0',
      borderRight: '1px solid #e2e8f0',
      borderBottom: '1px solid #e2e8f0',
      borderLeft: `4px solid ${color}`,
      borderRadius: '14px', padding: '20px 22px',
      boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
      transition: 'box-shadow 0.2s, transform 0.2s',
      cursor: to ? 'pointer' : 'default',
    }}
      onMouseEnter={e => { if (to) { e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.1)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.05)'; e.currentTarget.style.transform = 'none'; }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>{icon}</div>
        {to && <span style={{ fontSize: '12px', color: '#94a3b8' }}>View →</span>}
      </div>
      <div style={{ fontSize: '30px', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.02em', marginBottom: '4px' }}>{value}</div>
      <div style={{ fontSize: '13px', fontWeight: '600', color: '#475569', marginBottom: '2px' }}>{label}</div>
      {sub && <div style={{ fontSize: '12px', color: '#94a3b8' }}>{sub}</div>}
    </div>
  );
  return to ? <Link to={to} style={{ textDecoration: 'none' }}>{inner}</Link> : inner;
}

export function MiniActivityRow({ log }) {
  const txn = TRANSACTION_TYPES[log.transactionType];
  const delta = log.delta;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
      <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: txn?.bg || '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', flexShrink: 0 }}>
        {txn?.label?.[0] || '?'}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.productName}</div>
        <div style={{ fontSize: '11px', color: '#94a3b8' }}>{log.userName} · {log.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
      </div>
      <span style={{ fontSize: '14px', fontWeight: '800', color: delta > 0 ? '#16a34a' : delta < 0 ? '#ef4444' : '#64748b', flexShrink: 0 }}>
        {delta > 0 ? `+${delta}` : delta}
      </span>
      <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '20px', background: txn?.bg, color: txn?.color, fontWeight: '600', flexShrink: 0 }}>
        {txn?.label}
      </span>
    </div>
  );
}

export function LowStockRow({ product }) {
  const deficit = product.minStock != null
    ? product.minStock - product.stock
    : product.moq - product.stock;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444', flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{product.name}</div>
        <div style={{ fontSize: '11px', color: '#94a3b8' }}>{product.group}</div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontSize: '14px', fontWeight: '800', color: '#ef4444' }}>{product.stock}</div>
        <div style={{ fontSize: '10px', color: '#94a3b8' }}>need {deficit} more</div>
      </div>
    </div>
  );
}
