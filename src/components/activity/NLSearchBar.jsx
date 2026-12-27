import { useState, useRef } from 'react';
import { TRANSACTION_TYPES } from '../../utils/stockUtils';
import { runGatekeeper, runQuickAnalysis, runDeepAnalysis } from '../../utils/aiPipeline';
import { DATE_PRESETS } from '../../utils/logFilters';

// ── Agent progress stages ─────────────────────────────────────────────────────
export const AGENT_STAGES = [
  { id: 'coordinator', label: 'Coordinator', icon: '🧠', desc: 'Plans execution' },
  { id: 'specialist',  label: 'Specialist',  icon: '⚙️', desc: 'Extracts filters' },
  { id: 'critic',      label: 'Critic',      icon: '🔍', desc: 'Reviews output' },
  { id: 'validator',   label: 'Validator',   icon: '✅', desc: 'Final check' },
];

export function AgentProgress({ stages }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
      {AGENT_STAGES.map(agent => {
        const s = stages[agent.id] || { status: 'waiting' };
        const c = {
          waiting: { bg: '#f8fafc', border: '#e2e8f0', text: '#94a3b8', icon: agent.icon },
          running: { bg: '#fffbeb', border: '#fde68a', text: '#92400e', icon: '⏳' },
          done:    { bg: '#f0fdf4', border: '#bbf7d0', text: '#166534', icon: '✅' },
          error:   { bg: '#fef2f2', border: '#fecaca', text: '#991b1b', icon: '⚠️' },
          flagged: { bg: '#fff7ed', border: '#fed7aa', text: '#9a3412', icon: '🚩' },
        }[s.status] || { bg: '#f8fafc', border: '#e2e8f0', text: '#94a3b8', icon: agent.icon };
        return (
          <div key={agent.id} style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            padding: '7px 12px', borderRadius: '8px',
            backgroundColor: c.bg, border: `1px solid ${c.border}`,
            transition: 'all 0.25s ease',
          }}>
            <span style={{ fontSize: '13px', flexShrink: 0 }}>{c.icon}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: '12px', fontWeight: '700', color: c.text }}>{agent.label}</span>
              {s.message && (
                <span style={{ fontSize: '11px', color: c.text, opacity: 0.75, marginLeft: '8px' }}>
                  — {s.message}
                </span>
              )}
            </div>
            {s.status === 'running' && (
              <span style={{
                width: '7px', height: '7px', borderRadius: '50%',
                backgroundColor: '#f59e0b', flexShrink: 0, display: 'inline-block',
              }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── NL Search Bar — multi-agent pipeline ──────────────────────────────────────
export function NLSearchBar({ users, allGroups, onApply, onClear, isMobile }) {
  const [nlInput,        setNlInput]        = useState('');
  const [tier,           setTier]           = useState('quick');
  const [interpreting,   setInterpreting]   = useState(false);
  const [error,          setError]          = useState('');
  const [interpretation, setInterpretation] = useState('');
  const [resultTier,     setResultTier]     = useState(null);
  const [resultConf,     setResultConf]     = useState(null);
  const [resultWarning,  setResultWarning]  = useState(null);
  const [agentStages,    setAgentStages]    = useState({});
  const [apiCalls,       setApiCalls]       = useState(0);
  const [hasApplied,     setHasApplied]     = useState(false);
  const [showAgents,     setShowAgents]     = useState(false);
  const inputRef = useRef(null);

  const validTypes   = Object.keys(TRANSACTION_TYPES).join(', ');
  const validPresets = DATE_PRESETS.map(p => p.value).join(', ');
  const userList     = users.filter(u => u !== 'All').join(', ') || 'none known';
  const groupList    = allGroups.join(', ') || 'none known';

  const updateStage = (stage, status, message) =>
    setAgentStages(prev => ({ ...prev, [stage]: { status, message } }));

  const resetState = () => {
    setError(''); setInterpretation(''); setResultTier(null);
    setResultConf(null); setResultWarning(null);
    setAgentStages({}); setApiCalls(0);
  };

  const handleSubmit = async (chosenTier) => {
    const q = nlInput.trim();
    if (!q) return;
    setInterpreting(true);
    resetState();
    if (chosenTier === 'deep') {
      setShowAgents(true);
      AGENT_STAGES.forEach(a => updateStage(a.id, 'waiting', ''));
    } else {
      setShowAgents(false);
    }

    try {
      // ── Gatekeeper ─────────────────────────────────────────────────────────
      const gate = await runGatekeeper(q);
      const gateCalls = gate.fromCache ? 0 : 1;

      if (!gate.valid) {
        setError(`Not an inventory query — try "sales last week" or "write-offs by Rahul".`);
        setInterpreting(false);
        return;
      }
      if (gate.clarifyingQuestion) {
        setError(`Clarification needed: ${gate.clarifyingQuestion}`);
        setInterpreting(false);
        return;
      }

      let result;

      if (chosenTier === 'quick') {
        result = await runQuickAnalysis(q, validTypes, validPresets, userList, groupList);
        setApiCalls(gateCalls + (result.fromCache ? 0 : 1));
        if (result.confidence === 'low' || result.suggestDeepAnalysis) {
          setError('Quick Analysis is uncertain — try Deep Analysis (🔍) for a more thorough result.');
          setResultConf('low');
          setInterpreting(false);
          return;
        }
      } else {
        result = await runDeepAnalysis(
          q, validTypes, validPresets, userList, groupList,
          ({ stage, status, message }) => updateStage(stage, status, message)
        );
        setApiCalls(gateCalls + (result.apiCallsUsed || 0));
      }

      // Apply all filter fields returned by AI
      onApply({
        search:       result.search       ?? '',
        filterTypes:  result.filterTypes  ?? [],
        filterUser:   result.filterUser   ?? 'All',
        filterGroups: result.filterGroups ?? [],
        datePreset:   result.datePreset   ?? 'month',
        sortKey:      result.sortKey      ?? 'timestamp',
        sortDir:      result.sortDir      ?? 'desc',
      });

      setInterpretation(result.interpretation || '');
      setResultTier(result.tier);
      setResultConf(result.confidence);
      setResultWarning(result.warning || null);
      setHasApplied(true);

    } catch (err) {
      const is503 = err.message?.includes('503');
      setError(is503
        ? 'Gemini is temporarily busy — wait a few seconds and try again.'
        : `Could not interpret query — ${err.message}`
      );
      console.error('AI pipeline error:', err);
    } finally {
      setInterpreting(false);
    }
  };

  const handleClear = () => {
    setNlInput(''); resetState();
    setHasApplied(false); setShowAgents(false);
    onClear();
    inputRef.current?.focus();
  };

  const confColor = { high: '#16a34a', medium: '#ca8a04', low: '#ef4444' }[resultConf] || '#94a3b8';
  const tierLabel = resultTier === 'deep' ? '🔍 Deep' : resultTier === 'quick' ? '⚡ Quick' : null;
  const doneAgents = Object.values(agentStages).filter(s => s.status === 'done').length;

  return (
    <div style={nlStyles.wrapper}>
      {/* Tier selector */}
      <div style={nlStyles.tierRow}>
        <span style={nlStyles.tierLabel}>AI Analysis:</span>
        <button
          onClick={() => setTier('quick')}
          style={{ ...nlStyles.tierBtn, ...(tier === 'quick' ? nlStyles.tierBtnActiveQuick : {}) }}
          title="2 API calls · ~1.5s · Good for simple queries"
        >⚡ Quick</button>
        <button
          onClick={() => setTier('deep')}
          style={{ ...nlStyles.tierBtn, ...(tier === 'deep' ? nlStyles.tierBtnActiveDeep : {}) }}
          title="3–5 API calls · ~6–8s · Gatekeeper → Coordinator → Specialist → Critic → Validator"
        >🔍 Deep</button>
        {apiCalls > 0 && (
          <span style={nlStyles.apiCallBadge}>{apiCalls} API call{apiCalls !== 1 ? 's' : ''}</span>
        )}
      </div>

      {/* Input */}
      <div style={nlStyles.inputRow}>
        <span style={nlStyles.aiIcon}>✨</span>
        <input
          ref={inputRef}
          type="text"
          value={nlInput}
          onChange={e => {
            setNlInput(e.target.value);
            if (hasApplied) { setInterpretation(''); setHasApplied(false); setShowAgents(false); }
          }}
          onKeyDown={e => { if (e.key === 'Enter') handleSubmit(tier); if (e.key === 'Escape') handleClear(); }}
          placeholder={tier === 'deep'
            ? 'Ask anything — e.g. "which products in stationary had write-offs?"'
            : 'Ask in plain English — e.g. "write-offs by Rahul last week" or "sales in stationary"'}
          style={{ ...nlStyles.input, fontSize: isMobile ? '16px' : '14px' }}
          disabled={interpreting}
        />
        {nlInput && !interpreting && (
          <button onClick={handleClear} style={nlStyles.clearBtn}>✕</button>
        )}
        <button
          onClick={() => handleSubmit(tier)}
          disabled={interpreting || !nlInput.trim()}
          style={interpreting || !nlInput.trim() ? nlStyles.searchBtnDisabled : nlStyles.searchBtn}
        >
          {interpreting ? '…' : 'Search'}
        </button>
      </div>

      {/* Deep agent progress */}
      {tier === 'deep' && showAgents && (interpreting || hasApplied) && (
        <AgentProgress stages={agentStages} />
      )}

      {/* Interpretation tag */}
      {interpretation && !error && (
        <div style={nlStyles.interpretationTag}>
          <span style={nlStyles.aiLabel}>AI interpreted:</span>
          <span style={nlStyles.interpretationText}>{interpretation}</span>
          {tierLabel && (
            <span style={{
              ...nlStyles.tierBadge,
              color: resultTier === 'deep' ? '#7c3aed' : '#1d4ed8',
              borderColor: resultTier === 'deep' ? '#c4b5fd' : '#bfdbfe',
              backgroundColor: resultTier === 'deep' ? '#f5f3ff' : '#eff6ff',
            }}>{tierLabel}</span>
          )}
          {resultConf && (
            <span style={{ ...nlStyles.confBadge, color: confColor, borderColor: confColor + '44' }}>
              {resultConf} confidence
            </span>
          )}
          <button onClick={handleClear} style={nlStyles.clearFilterBtn}>Clear AI filters</button>
        </div>
      )}

      {/* Validator warning */}
      {resultWarning && (
        <div style={nlStyles.warningTag}>
          🚩 <strong>Validator flagged:</strong> {resultWarning}
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={nlStyles.errorTag}>
          <span>⚠️ {error}</span>
          <button onClick={() => setError('')} style={nlStyles.dismissBtn}>✕</button>
        </div>
      )}

      {/* Quick loading */}
      {interpreting && tier === 'quick' && (
        <div style={nlStyles.loadingTag}>
          <span style={nlStyles.loadingDot} />
          Running Quick Analysis — Gatekeeper → Executor…
        </div>
      )}

      {/* Deep completed summary */}
      {!interpreting && showAgents && hasApplied && (
        <div style={nlStyles.deepSummary}>
          <span style={nlStyles.deepSummaryText}>
            🔍 Deep complete · {apiCalls} API calls · {doneAgents}/{AGENT_STAGES.length} agents passed
          </span>
          <button onClick={() => setShowAgents(false)} style={nlStyles.collapseBtn}>Hide details</button>
        </div>
      )}
    </div>
  );
}

export const nlStyles = {
  wrapper:          { backgroundColor: '#fafbff', border: '1.5px solid #c7d2fe', borderRadius: '12px', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' },
  tierRow:          { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' },
  tierLabel:        { fontSize: '12px', fontWeight: '700', color: '#6366f1', textTransform: 'uppercase', letterSpacing: '0.06em' },
  tierBtn:          { padding: '5px 14px', borderRadius: '20px', border: '1.5px solid #e2e8f0', backgroundColor: '#ffffff', color: '#64748b', fontSize: '12px', fontWeight: '600', cursor: 'pointer', transition: 'all 0.15s' },
  tierBtnActiveQuick: { backgroundColor: '#eff6ff', borderColor: '#3b82f6', color: '#1d4ed8' },
  tierBtnActiveDeep:  { backgroundColor: '#f5f3ff', borderColor: '#7c3aed', color: '#6d28d9' },
  apiCallBadge:     { fontSize: '11px', color: '#94a3b8', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', padding: '2px 8px', borderRadius: '20px', marginLeft: 'auto' },
  inputRow:         { display: 'flex', alignItems: 'center', gap: '8px' },
  aiIcon:           { fontSize: '16px', flexShrink: 0 },
  input:            { flex: 1, padding: '9px 12px', border: '1.5px solid #e0e7ff', borderRadius: '8px', backgroundColor: '#ffffff', color: '#1e293b', outline: 'none', fontFamily: 'inherit', fontWeight: '500' },
  clearBtn:         { background: 'none', border: 'none', color: '#94a3b8', fontSize: '14px', cursor: 'pointer', padding: '4px 6px', flexShrink: 0 },
  searchBtn:        { padding: '9px 18px', backgroundColor: '#6366f1', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', flexShrink: 0, boxShadow: '0 4px 12px rgba(99,102,241,0.3)' },
  searchBtnDisabled:{ padding: '9px 18px', backgroundColor: '#c7d2fe', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '13px', cursor: 'not-allowed', flexShrink: 0 },
  interpretationTag:{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', backgroundColor: '#eef2ff', border: '1px solid #c7d2fe', borderRadius: '8px', padding: '8px 12px', fontSize: '12px' },
  aiLabel:          { fontWeight: '800', color: '#4f46e5', flexShrink: 0, fontSize: '12px' },
  interpretationText:{ color: '#374151', flex: 1, fontWeight: '500', minWidth: '120px' },
  tierBadge:        { fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '20px', border: '1px solid', flexShrink: 0 },
  confBadge:        { fontSize: '11px', fontWeight: '600', padding: '2px 8px', borderRadius: '20px', backgroundColor: '#ffffff', border: '1px solid', flexShrink: 0 },
  clearFilterBtn:   { padding: '4px 12px', backgroundColor: '#ffffff', border: '1.5px solid #c7d2fe', color: '#6366f1', borderRadius: '8px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', flexShrink: 0 },
  warningTag:       { backgroundColor: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', color: '#9a3412', lineHeight: 1.5 },
  errorTag:         { display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', color: '#dc2626', fontWeight: '500' },
  dismissBtn:       { background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '13px', padding: '0 4px' },
  loadingTag:       { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#6366f1', fontStyle: 'italic', fontWeight: '500' },
  loadingDot:       { width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#6366f1', display: 'inline-block', flexShrink: 0 },
  deepSummary:      { display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f5f3ff', border: '1px solid #c4b5fd', borderRadius: '8px', padding: '8px 12px' },
  deepSummaryText:  { fontSize: '12px', color: '#6d28d9', fontWeight: '600' },
  collapseBtn:      { fontSize: '11px', color: '#7c3aed', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', fontWeight: '600', padding: '0 4px' },
};
