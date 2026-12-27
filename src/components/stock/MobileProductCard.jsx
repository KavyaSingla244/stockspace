import { NoteButton } from './Notes';

// ─── Mobile product card ───────────────────────────────────────────────────────
export function MobileProductCard({
  product, index, activeTxn, canEdit, isAdmin,
  quantities, setQuantities, updating, errors, deleting,
  editingMinStock, setEditingMinStock, savingMinStock,
  handleKeyDown, handleMinStockKeyDown, cancelEditMinStock,
  startEditMinStock, handleDelete, isLow, inputRefs, qtyMin, qtyPlaceholder,
  setHistoryProduct, setEditProduct,
  notes, setNotes, openNotesFor, setOpenNotesFor,
}) {
  const low = isLow(product);
  const isEditingMs = product.id in editingMinStock;

  return (
    <div style={{
      ...mobileCardStyles.card,
      backgroundColor: low ? '#fff5f5' : '#ffffff',
      borderLeft: `4px solid ${low ? '#ef4444' : '#e2e8f0'}`,
    }}>
      {/* Top row: name + badges */}
      <div style={mobileCardStyles.topRow}>
        <div style={mobileCardStyles.nameBlock}>
          <span
            onClick={() => setHistoryProduct(product)}
            style={mobileCardStyles.productName}
          >
            {product.name}
          </span>
          <span style={mobileCardStyles.groupBadge}>{product.group}</span>
        </div>
        <div style={mobileCardStyles.stockBlock}>
          <span style={{
            ...mobileCardStyles.stockNumber,
            color: low ? '#ef4444' : '#16a34a',
            backgroundColor: low ? '#fef2f2' : '#f0fdf4',
          }}>
            {product.stock}
          </span>
          {low && <span style={mobileCardStyles.lowBadge}>LOW</span>}
        </div>
      </div>

      {/* Meta row: Min Stock / MOQ */}
      <div style={mobileCardStyles.metaRow}>
        <div style={mobileCardStyles.metaItem}>
          <span style={mobileCardStyles.metaLabel}>Min Stock</span>
          {isEditingMs ? (
            <input
              type="number"
              min="0"
              autoFocus
              value={editingMinStock[product.id]}
              onChange={e => setEditingMinStock(prev => ({ ...prev, [product.id]: e.target.value }))}
              onKeyDown={e => handleMinStockKeyDown(e, product)}
              onBlur={() => setTimeout(() => cancelEditMinStock(product.id), 150)}
              disabled={savingMinStock[product.id]}
              style={mobileCardStyles.minStockInput}
              placeholder="set"
            />
          ) : (
            <span
              onMouseDown={() => canEdit && startEditMinStock(product)}
              style={{ ...mobileCardStyles.metaValue, cursor: canEdit ? 'pointer' : 'default' }}
            >
              {product.minStock != null ? product.minStock : <span style={{ color: '#cbd5e1', fontStyle: 'italic' }}>not set</span>}
              {canEdit && <span style={{ fontSize: '10px', color: '#cbd5e1', marginLeft: '3px' }}>✎</span>}
            </span>
          )}
        </div>
        <div style={mobileCardStyles.metaItem}>
          <span style={mobileCardStyles.metaLabel}>MOQ</span>
          <span style={mobileCardStyles.metaValue}>{product.moq}</span>
        </div>
        {product.supplier && (
          <div style={mobileCardStyles.metaItem}>
            <span style={mobileCardStyles.metaLabel}>Supplier</span>
            <span style={{ ...mobileCardStyles.metaValue, maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block' }} title={product.supplier}>
              {product.supplier}
            </span>
          </div>
        )}
        {canEdit && (
          <div style={mobileCardStyles.iconActions}>
            <button onClick={() => setEditProduct(product)} style={mobileCardStyles.iconBtn} title="Edit product">✎</button>
            {isAdmin && (
              <button
                onClick={() => handleDelete(product)}
                disabled={deleting[product.id]}
                style={deleting[product.id] ? mobileCardStyles.deleteBtnDisabled : mobileCardStyles.deleteBtn}
              >
                {deleting[product.id] ? '...' : '🗑'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Update row */}
      {canEdit && (
        <div style={mobileCardStyles.updateRow}>
          {/* Qty input */}
          <input
            ref={el => inputRefs.current[product.id] = el}
            type="number"
            min={qtyMin}
            placeholder={qtyPlaceholder}
            value={quantities[product.id] || ''}
            onChange={e => setQuantities(prev => ({ ...prev, [product.id]: e.target.value }))}
            onKeyDown={e => handleKeyDown(e, product, index)}
            style={{
              ...mobileCardStyles.qtyInput,
              borderColor: activeTxn ? activeTxn.color + '88' : '#e2e8f0',
            }}
            disabled={updating[product.id]}
          />
          {/* Note button — full width row on mobile */}
          <NoteButton
            productId={product.id}
            productName={product.name}
            noteVal={notes[product.id] || ''}
            isMobile={true}
            openNotesFor={openNotesFor}
            setOpenNotesFor={setOpenNotesFor}
            notes={notes}
            setNotes={setNotes}
          />
          {updating[product.id] && <span style={mobileCardStyles.savingText}>saving…</span>}
          {errors[product.id] && (
            <span style={mobileCardStyles.errorText}>{errors[product.id]}</span>
          )}
          <span style={mobileCardStyles.enterHint}>↵ Enter to save</span>
        </div>
      )}
    </div>
  );
}

export const mobileCardStyles = {
  card: { borderRadius: '10px', borderTop: '1px solid #e2e8f0', borderRight: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', padding: '14px', marginBottom: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', backgroundColor: '#fff' },
  topRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' },
  nameBlock: { display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, marginRight: '10px' },
  productName: { fontSize: '15px', fontWeight: '600', color: '#1e293b', cursor: 'pointer', borderBottom: '1px dashed #94a3b8', alignSelf: 'flex-start' },
  groupBadge: { backgroundColor: '#eff6ff', color: '#3b82f6', padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '500', alignSelf: 'flex-start' },
  stockBlock: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', flexShrink: 0 },
  stockNumber: { padding: '4px 12px', borderRadius: '20px', fontSize: '18px', fontWeight: '800', display: 'inline-block' },
  lowBadge: { backgroundColor: '#fef2f2', color: '#ef4444', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: '700', letterSpacing: '0.05em', border: '1px solid #fecaca' },
  metaRow: { display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px', flexWrap: 'wrap' },
  metaItem: { display: 'flex', flexDirection: 'column', gap: '2px' },
  metaLabel: { fontSize: '10px', fontWeight: '600', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' },
  metaValue: { fontSize: '13px', color: '#374151', fontWeight: '500', display: 'inline-flex', alignItems: 'center' },
  minStockInput: { width: '72px', padding: '5px 7px', border: '1.5px solid #8b5cf6', borderRadius: '6px', fontSize: '13px', color: '#1e293b', backgroundColor: '#faf5ff', outline: 'none' },
  iconActions: { marginLeft: 'auto', display: 'flex', gap: '6px', alignItems: 'center' },
  iconBtn: { background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '15px', padding: '4px 6px', borderRadius: '6px' },
  deleteBtn: { padding: '5px 9px', backgroundColor: '#ffffff', border: '1.5px solid #fca5a5', color: '#ef4444', borderRadius: '8px', fontSize: '13px', cursor: 'pointer' },
  deleteBtnDisabled: { padding: '5px 9px', backgroundColor: '#f8fafc', border: '1.5px solid #e2e8f0', color: '#94a3b8', borderRadius: '8px', fontSize: '13px', cursor: 'not-allowed' },
  updateRow: { display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '10px', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap' },
  qtyInput: { width: '110px', padding: '10px 14px', backgroundColor: '#f8fafc', border: '2px solid', borderRadius: '8px', color: '#1e293b', fontSize: '16px', fontWeight: '600' },
  enterHint: { fontSize: '11px', color: '#94a3b8', fontStyle: 'italic', width: '100%' },
  savingText: { color: '#94a3b8', fontSize: '11px', fontStyle: 'italic' },
  errorText: { color: '#ef4444', fontSize: '12px', backgroundColor: '#fef2f2', padding: '3px 8px', borderRadius: '4px', width: '100%' },
};
// ──────────────────────────────────────────────────────────────────────────────
