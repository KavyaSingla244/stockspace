

// ─── Notes modal — full screen overlay on mobile, popover on desktop ──────────
export function NotesModal({ value, onChange, onClose, productName }) {
  return (
    <div style={notesModalStyles.overlay} onClick={onClose}>
      <div style={notesModalStyles.sheet} onClick={e => e.stopPropagation()}>
        <div style={notesModalStyles.header}>
          <div>
            <div style={notesModalStyles.title}>Transaction note</div>
            <div style={notesModalStyles.subtitle}>{productName}</div>
          </div>
          <button onClick={onClose} style={notesModalStyles.closeBtn}>✕</button>
        </div>
        <textarea
          autoFocus
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="Optional note for this transaction… e.g. 'Delivered by Sharma supplier' or 'Spoilage due to rain'"
          style={notesModalStyles.textarea}
          maxLength={200}
          rows={4}
        />
        <div style={notesModalStyles.footer}>
          <span style={notesModalStyles.charCount}>{value.length}/200 characters</span>
          <div style={{ display: 'flex', gap: '8px' }}>
            {value.trim() && (
              <button onClick={() => onChange('')} style={notesModalStyles.clearBtn}>Clear</button>
            )}
            <button onClick={onClose} style={notesModalStyles.doneBtn}>Done</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export const notesModalStyles = {
  overlay: { position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 200, backdropFilter: 'blur(2px)' },
  sheet: { backgroundColor: '#ffffff', borderRadius: '16px 16px 0 0', padding: '20px', width: '100%', maxWidth: '560px', boxShadow: '0 -8px 32px rgba(0,0,0,0.12)', border: '1px solid #e2e8f0', borderBottom: 'none' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' },
  title: { fontSize: '15px', fontWeight: '700', color: '#1e293b' },
  subtitle: { fontSize: '12px', color: '#94a3b8', marginTop: '2px' },
  closeBtn: { background: 'none', border: 'none', color: '#94a3b8', fontSize: '18px', cursor: 'pointer', padding: '2px 6px', borderRadius: '6px' },
  textarea: { width: '100%', boxSizing: 'border-box', border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px', fontSize: '14px', resize: 'none', backgroundColor: '#f8fafc', color: '#1e293b', outline: 'none', fontFamily: 'inherit', lineHeight: '1.5' },
  footer: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' },
  charCount: { fontSize: '12px', color: '#94a3b8' },
  clearBtn: { padding: '7px 14px', backgroundColor: '#f8fafc', border: '1.5px solid #e2e8f0', color: '#64748b', borderRadius: '8px', fontSize: '13px', cursor: 'pointer' },
  doneBtn: { padding: '7px 18px', backgroundColor: '#f59e0b', border: 'none', color: '#fff', borderRadius: '8px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' },
};

// ─── Notes trigger button (desktop inline popover) ────────────────────────────
export function NotesPopover({ value, onChange, onClose }) {
  return (
    <div style={notesPopoverStyles.popover} onClick={e => e.stopPropagation()}>
      <textarea
        autoFocus
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="Optional note for this transaction…"
        style={notesPopoverStyles.textarea}
        maxLength={200}
        rows={2}
      />
      <div style={notesPopoverStyles.footer}>
        <span style={notesPopoverStyles.charCount}>{value.length}/200</span>
        <div style={{ display: 'flex', gap: '6px' }}>
          {value.trim() && (
            <button onClick={() => onChange('')} style={notesPopoverStyles.clearBtn}>Clear</button>
          )}
          <button onClick={onClose} style={notesPopoverStyles.doneBtn}>Done</button>
        </div>
      </div>
    </div>
  );
}

export const notesPopoverStyles = {
  popover: { position: 'absolute', top: 'calc(100% + 6px)', left: 0, zIndex: 50, backgroundColor: '#fffbeb', border: '1.5px solid #fde68a', borderRadius: '10px', padding: '10px', width: '260px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' },
  textarea: { width: '100%', boxSizing: 'border-box', border: '1px solid #fde68a', borderRadius: '6px', padding: '6px 8px', fontSize: '13px', resize: 'none', backgroundColor: '#ffffff', color: '#1e293b', outline: 'none', fontFamily: 'inherit' },
  footer: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' },
  charCount: { fontSize: '10px', color: '#92400e' },
  clearBtn: { padding: '3px 8px', backgroundColor: '#ffffff', border: '1px solid #fde68a', color: '#92400e', borderRadius: '5px', fontSize: '11px', cursor: 'pointer' },
  doneBtn: { padding: '4px 12px', backgroundColor: '#f59e0b', border: 'none', color: '#fff', borderRadius: '6px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' },
};

// ─── Note trigger button shared component ─────────────────────────────────────
// Renders as a labeled button; on mobile uses full-sheet modal, on desktop uses popover
export function NoteButton({ productId, noteVal, isMobile, openNotesFor, setOpenNotesFor, setNotes }) {
  const hasNote = noteVal.trim().length > 0;

  const handleClick = (e) => {
    e.stopPropagation();
    setOpenNotesFor(openNotesFor === productId ? null : productId);
  };

  const isOpen = openNotesFor === productId;

  return (
    <div style={{ position: 'relative', display: 'inline-flex' }}>
      <button
        onClick={handleClick}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          padding: isMobile ? '9px 12px' : '7px 10px',
          border: '1.5px solid',
          borderRadius: '8px',
          fontSize: '13px',
          cursor: 'pointer',
          fontWeight: hasNote ? '600' : '400',
          backgroundColor: hasNote ? '#fffbeb' : '#f8fafc',
          borderColor: hasNote ? '#fde68a' : '#e2e8f0',
          color: hasNote ? '#92400e' : '#64748b',
          whiteSpace: 'nowrap',
          flexShrink: 0,
          position: 'relative',
        }}
        title={hasNote ? 'Edit transaction note' : 'Add a note to this transaction'}
      >
        <span style={{ fontSize: '14px' }}>📝</span>
        <span style={{ fontSize: '12px' }}>{hasNote ? 'Note added' : 'Add note'}</span>
        {hasNote && (
          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#f59e0b', border: '1.5px solid #fff', position: 'absolute', top: '-3px', right: '-3px' }} />
        )}
      </button>

      {/* Desktop: popover. Mobile: full sheet modal handled at page level */}
      {!isMobile && isOpen && (
        <NotesPopover
          value={noteVal}
          onChange={v => setNotes(prev => ({ ...prev, [productId]: v }))}
          onClose={() => setOpenNotesFor(null)}
        />
      )}
    </div>
  );
}
