import { useState } from 'react'
import MessageScanner from './MessageScanner'

const DEMO_IDS = [
  { id: '9876543210', label: 'Mixed – High Risk', risk: 'HIGH' },
  { id: '9123456789', label: 'Known Fraudster',   risk: 'HIGH' },
  { id: '8800001234', label: 'Clean Account',      risk: 'LOW'  },
  { id: '7700009999', label: 'Suspicious UPI',     risk: 'MEDIUM' },
]

const RISK_COLORS = {
  HIGH:   { color: 'var(--accent-red)',    bg: 'rgba(255,59,92,0.1)' },
  MEDIUM: { color: 'var(--accent-yellow)', bg: 'rgba(255,193,50,0.1)' },
  LOW:    { color: 'var(--accent-cyan)',   bg: 'rgba(0,229,200,0.1)' },
}

export default function SearchPanel({ onAnalyze, loading }) {
  const [inputId, setInputId] = useState('')

  const submit = (id) => {
    const target = id || inputId.trim()
    if (target) { setInputId(target); onAnalyze(target) }
  }

  return (
    <div className="flex flex-col gap-4 overflow-y-auto h-full" style={{ paddingRight: 2 }}>
      {/* Header */}
      <div>
        <div style={{
          fontFamily: 'JetBrains Mono', fontSize: 9, color: 'var(--text-dim)',
          textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 4,
        }}>
          Target Identifier
        </div>
        <div style={{ position: 'relative' }}>
          <input
            className="fm-input"
            placeholder="Phone / UPI ID…"
            value={inputId}
            onChange={e => setInputId(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && submit()}
            style={{ paddingRight: 44 }}
          />
          <button
            onClick={() => submit()}
            disabled={loading || !inputId.trim()}
            style={{
              position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
              background: 'var(--accent-cyan)', color: '#050508',
              border: 'none', borderRadius: 6, padding: '4px 8px',
              cursor: 'pointer', fontSize: 14, fontWeight: 700,
              opacity: (loading || !inputId.trim()) ? 0.4 : 1,
            }}
          >
            {loading ? '…' : '→'}
          </button>
        </div>
      </div>

      {/* Analyze button */}
      <button
        className="fm-btn"
        onClick={() => submit()}
        disabled={loading || !inputId.trim()}
        style={{ width: '100%' }}
      >
        {loading
          ? <><span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Analyzing…</>
          : '⚡ Run K-Hop Analysis'}
      </button>

      {/* Demo IDs */}
      <div>
        <div style={{
          fontFamily: 'JetBrains Mono', fontSize: 9, color: 'var(--text-dim)',
          textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 8,
        }}>
          Demo Identifiers
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {DEMO_IDS.map(d => {
            const rc = RISK_COLORS[d.risk]
            return (
              <button
                key={d.id}
                onClick={() => submit(d.id)}
                disabled={loading}
                style={{
                  background: 'var(--bg-surface)', border: '1px solid var(--border)',
                  borderRadius: 8, padding: '9px 12px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = rc.color; e.currentTarget.style.background = rc.bg }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-surface)' }}
              >
                <div>
                  <div style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: 'var(--text-primary)' }}>{d.id}</div>
                  <div style={{ fontFamily: 'DM Sans', fontSize: 11, color: 'var(--text-secondary)', marginTop: 1 }}>{d.label}</div>
                </div>
                <span style={{
                  fontFamily: 'JetBrains Mono', fontSize: 9, fontWeight: 700,
                  color: rc.color, background: rc.bg,
                  padding: '2px 7px', borderRadius: 4, textTransform: 'uppercase',
                }}>
                  {d.risk}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: 'var(--border)' }} />

      {/* Message scanner */}
      <MessageScanner />
    </div>
  )
}
