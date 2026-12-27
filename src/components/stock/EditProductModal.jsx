import { useState } from 'react';
import { updateProductDetails } from '../../utils/stockUtils';

export function EditProductModal({ product, orgId, onClose }) {
  const [name, setName]         = useState(product.name);
  const [group, setGroup]       = useState(product.group);
  const [moq, setMoq]           = useState(product.moq);
  const [minStock, setMinStock] = useState(product.minStock ?? '');
  const [costPrice, setCostPrice] = useState(product.costPrice ?? '');
  const [supplier, setSupplier]   = useState(product.supplier ?? '');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const handleSave = async () => {
    if (!name.trim() || !group.trim()) { setError('Name and group are required.'); return; }
    if (isNaN(moq) || Number(moq) < 0) { setError('MOQ must be a valid non-negative number.'); return; }
    if (minStock !== '' && (isNaN(minStock) || Number(minStock) < 0)) {
      setError('Min Stock must be a valid non-negative number.'); return;
    }
    if (costPrice !== '' && (isNaN(costPrice) || Number(costPrice) < 0)) {
      setError('Cost Price must be a valid non-negative number.'); return;
    }
    setLoading(true); setError('');
    try {
      const updates = {
        name: name.trim(),
        group: group.trim(),
        moq: Number(moq),
      };
      updates.minStock = minStock !== '' ? Number(minStock) : null;
      updates.costPrice = costPrice !== '' ? Number(costPrice) : null;
      updates.supplier = supplier.trim() || null;

await updateProductDetails(product.id, updates, orgId);
      onClose();
    } catch (err) {
      setError('Failed to update product. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const inventoryValue = costPrice !== '' && !isNaN(costPrice)
    ? (Number(costPrice) * product.stock).toLocaleString('en-IN')
    : null;

  return (
    <div style={editStyles.overlay}>
      <div style={editStyles.modal}>
        <div style={editStyles.header}>
          <div>
            <h2 style={editStyles.title}>Edit Product</h2>
            <p style={editStyles.subtitle}>Stock value cannot be changed here — use transactions</p>
          </div>
          <button onClick={onClose} style={editStyles.closeBtn}>✕</button>
        </div>

        {error && <div style={editStyles.error}>{error}</div>}

        <div style={editStyles.sectionLabel}>Basic Details</div>
        {[
          { label: 'Product Name',                 value: name,  set: setName,  type: 'text',   placeholder: 'e.g. Basmati Rice 5kg' },
          { label: 'Group / Category',             value: group, set: setGroup, type: 'text',   placeholder: 'e.g. Grains' },
          { label: 'MOQ (supplier minimum order)', value: moq,   set: setMoq,   type: 'number', placeholder: '50' },
          { label: 'Min Stock (low-stock threshold)', value: minStock, set: setMinStock, type: 'number', placeholder: 'e.g. 20 (optional)' },
        ].map(field => (
          <div key={field.label} style={editStyles.field}>
            <label style={editStyles.label}>{field.label}</label>
            <input
              type={field.type}
              value={field.value}
              onChange={e => field.set(e.target.value)}
              placeholder={field.placeholder}
              style={editStyles.input}
            />
          </div>
        ))}

        <div style={editStyles.sectionLabel}>Sourcing & Value</div>
        {[
          { label: 'Cost Price (₹ per unit)', value: costPrice, set: setCostPrice, type: 'number', placeholder: 'e.g. 250.00 (optional)' },
          { label: 'Supplier Name',           value: supplier,  set: setSupplier,  type: 'text',   placeholder: 'e.g. Reliance Fresh Wholesale (optional)' },
        ].map(field => (
          <div key={field.label} style={editStyles.field}>
            <label style={editStyles.label}>{field.label}</label>
            <input
              type={field.type}
              value={field.value}
              onChange={e => field.set(e.target.value)}
              placeholder={field.placeholder}
              style={editStyles.input}
            />
          </div>
        ))}

        <div style={editStyles.currentStock}>
          <span style={editStyles.currentStockLabel}>Current Stock</span>
          <span style={editStyles.currentStockValue}>{product.stock}</span>
          {inventoryValue && (
            <span style={editStyles.inventoryValueBadge}>≈ ₹{inventoryValue} value</span>
          )}
          <span style={editStyles.currentStockHint}>use a transaction to change this</span>
        </div>

        <div style={editStyles.actions}>
          <button onClick={onClose} style={editStyles.cancelBtn}>Cancel</button>
          <button onClick={handleSave} disabled={loading} style={loading ? editStyles.saveBtnDisabled : editStyles.saveBtn}>
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

export const editStyles = {
  overlay: { position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' },
  modal: { backgroundColor: '#ffffff', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.15)', border: '1px solid #e2e8f0', margin: '0 16px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' },
  title: { fontSize: '18px', fontWeight: '700', color: '#1e293b', marginBottom: '4px' },
  subtitle: { fontSize: '12px', color: '#94a3b8' },
  closeBtn: { background: 'none', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer', padding: '4px' },
  error: { backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '14px' },
  sectionLabel: { fontSize: '11px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px', marginTop: '6px' },
  field: { marginBottom: '14px' },
  label: { display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' },
  input: { width: '100%', padding: '10px 12px', backgroundColor: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '8px', color: '#1e293b', fontSize: '14px', boxSizing: 'border-box' },
  currentStock: { backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px 14px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
  currentStockLabel: { fontSize: '13px', fontWeight: '600', color: '#64748b' },
  currentStockValue: { fontSize: '18px', fontWeight: '800', color: '#1e293b' },
  inventoryValueBadge: { fontSize: '12px', fontWeight: '600', color: '#16a34a', backgroundColor: '#f0fdf4', padding: '2px 8px', borderRadius: '6px' },
  currentStockHint: { fontSize: '11px', color: '#94a3b8', fontStyle: 'italic' },
  actions: { display: 'flex', gap: '8px', justifyContent: 'flex-end' },
  cancelBtn: { padding: '9px 18px', backgroundColor: '#ffffff', border: '1.5px solid #e2e8f0', color: '#64748b', borderRadius: '8px', fontSize: '13px', cursor: 'pointer' },
  saveBtn: { padding: '9px 18px', backgroundColor: '#3b82f6', border: 'none', color: '#ffffff', borderRadius: '8px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', boxShadow: '0 4px 12px rgba(59,130,246,0.3)' },
  saveBtnDisabled: { padding: '9px 18px', backgroundColor: '#93c5fd', border: 'none', color: '#ffffff', borderRadius: '8px', fontSize: '13px', cursor: 'not-allowed' },
};
