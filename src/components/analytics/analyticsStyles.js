

export const SALE_TYPES = ['sale'];

export const LOSS_TYPES = ['writeoff'];

export const mobileStyles = {
  card: { backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', borderLeft: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px', marginBottom: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' },
  cardTopRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' },
  rank: { fontSize: '11px', fontWeight: '700', color: '#94a3b8', marginRight: '6px' },
  name: { fontSize: '14px', fontWeight: '600', color: '#1e293b' },
  badge: { padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '700', flexShrink: 0 },
  metaRow: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' },
  groupBadge: { backgroundColor: '#eff6ff', color: '#3b82f6', padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '500' },
  metaText: { fontSize: '12px', color: '#64748b' },
};

export const styles = {
  header: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' },
  title: { fontSize: '24px', fontWeight: '700', color: '#1e293b', marginBottom: '4px' },
  subtitle: { fontSize: '14px', color: '#64748b' },
  periodSelector: { display: 'flex', alignItems: 'center', gap: '8px' },
  periodLabel: { fontSize: '13px', color: '#64748b' },
  select: { padding: '8px 14px', backgroundColor: '#ffffff', borderTop: '1.5px solid #e2e8f0', borderRight: '1.5px solid #e2e8f0', borderBottom: '1.5px solid #e2e8f0', borderLeft: '1.5px solid #e2e8f0', borderRadius: '8px', color: '#1e293b', fontSize: '13px', cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' },
  cards: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '24px' },
  card: { borderRadius: '12px', padding: '20px', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', borderLeft: '1px solid #e2e8f0', transition: 'all 0.2s ease', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' },
  cardValue: { fontSize: '32px', fontWeight: '800', marginBottom: '4px' },
  cardLabel: { fontSize: '13px', color: '#64748b', fontWeight: '500' },
  pageTabs: { display: 'flex', gap: '0', marginBottom: '28px', borderBottom: '2px solid #e2e8f0' },
  pageTabActive: { padding: '10px 20px', borderTop: 'none', borderRight: 'none', borderLeft: 'none', background: 'none', borderBottom: '2px solid #3b82f6', marginBottom: '-2px', color: '#3b82f6', fontSize: '14px', fontWeight: '700', cursor: 'pointer' },
  pageTabInactive: { padding: '10px 20px', borderTop: 'none', borderRight: 'none', borderBottom: 'none', borderLeft: 'none', background: 'none', color: '#94a3b8', fontSize: '14px', fontWeight: '500', cursor: 'pointer' },
  tabs: { display: 'flex', gap: '4px', marginBottom: '20px', backgroundColor: '#f1f5f9', padding: '4px', borderRadius: '10px', width: 'fit-content' },
  tabActive: { padding: '8px 18px', borderRadius: '8px', borderTop: 'none', borderRight: 'none', borderBottom: 'none', borderLeft: 'none', backgroundColor: '#ffffff', color: '#1e293b', fontSize: '13px', fontWeight: '600', cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,0.1)', whiteSpace: 'nowrap' },
  tabInactive: { padding: '8px 18px', borderRadius: '8px', borderTop: 'none', borderRight: 'none', borderBottom: 'none', borderLeft: 'none', backgroundColor: 'transparent', color: '#64748b', fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' },
  sectionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' },
  sectionSubtitle: { fontSize: '13px', color: '#64748b' },
  exportBtn: { padding: '8px 16px', backgroundColor: '#ffffff', borderTop: '1.5px solid #e2e8f0', borderRight: '1.5px solid #e2e8f0', borderBottom: '1.5px solid #e2e8f0', borderLeft: '1.5px solid #e2e8f0', color: '#475569', borderRadius: '8px', fontSize: '13px', cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' },
  chartWrapper: { backgroundColor: '#ffffff', borderRadius: '12px', padding: '20px', marginBottom: '16px', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', borderLeft: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  thresholdRow: { display: 'flex', alignItems: 'center', gap: '8px' },
  thresholdInput: { width: '70px', padding: '7px 10px', backgroundColor: '#ffffff', borderTop: '1.5px solid #e2e8f0', borderRight: '1.5px solid #e2e8f0', borderBottom: '1.5px solid #e2e8f0', borderLeft: '1.5px solid #e2e8f0', borderRadius: '8px', color: '#1e293b', fontSize: '13px' },
  emptyState: { textAlign: 'center', padding: '60px 24px', backgroundColor: '#ffffff', borderRadius: '12px', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', borderLeft: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  emptyTitle: { fontSize: '16px', fontWeight: '600', color: '#1e293b', marginBottom: '8px' },
  emptySubtitle: { fontSize: '13px', color: '#94a3b8' },
  tableWrapper: { backgroundColor: '#ffffff', borderRadius: '12px', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', borderLeft: '1px solid #e2e8f0', overflow: 'auto', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  table: { width: '100%', borderCollapse: 'collapse', minWidth: '500px' },
  th: { padding: '13px 16px', textAlign: 'left', color: '#64748b', fontSize: '12px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', backgroundColor: '#f8fafc', whiteSpace: 'nowrap', borderBottom: '1px solid #e2e8f0' },
  tr: { borderBottom: '1px solid #f1f5f9', transition: 'all 0.15s ease' },
  tdName: { padding: '13px 16px', color: '#1e293b', fontSize: '14px', fontWeight: '500' },
  td: { padding: '13px 16px', color: '#374151', fontSize: '14px' },
  groupBadge: { backgroundColor: '#eff6ff', color: '#3b82f6', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: '500' },
  soldValue: { backgroundColor: '#eff6ff', color: '#3b82f6', padding: '3px 12px', borderRadius: '6px', fontWeight: '700', fontSize: '14px' },
  slowValue: { backgroundColor: '#fff7ed', color: '#f97316', padding: '3px 12px', borderRadius: '6px', fontWeight: '700', fontSize: '14px' },
  lossValue: { backgroundColor: '#fff7ed', color: '#f97316', padding: '3px 12px', borderRadius: '6px', fontWeight: '700', fontSize: '14px' },
  overstockValue: { backgroundColor: '#fef2f2', color: '#ef4444', padding: '3px 12px', borderRadius: '6px', fontWeight: '700', fontSize: '14px' },
  revenueValue: { backgroundColor: '#f0fdf4', color: '#16a34a', padding: '3px 12px', borderRadius: '6px', fontWeight: '700', fontSize: '14px' },
  deadValue: { backgroundColor: '#fdf4ff', color: '#9333ea', padding: '3px 12px', borderRadius: '6px', fontWeight: '700', fontSize: '14px' },
};

export const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#84cc16'];
