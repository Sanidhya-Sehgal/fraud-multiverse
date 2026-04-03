const RISK_COLOR = {
  HIGH:    '#f43f5e',
  MEDIUM:  '#f59e0b',
  LOW:     '#10b981',
  INVALID: '#64748b',
}

const TYPE_ICON = { phone: '📱', email: '✉️', upi: '💳', message: '💬' }

export default function HistoryPanel({ history, onSelect }) {
  if (!history || history.length === 0) {
    return (
      <div style={{ padding: '20px 0', textAlign: 'center' }}>
        <p style={{ color: 'var(--dim)', fontSize: 12 }}>No searches yet</p>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <div style={{
        fontSize: 10, color: 'var(--dim)', textTransform: 'uppercase',
        letterSpacing: '0.12em', marginBottom: 4,
      }}>Recent Searches</div>
      {history.map((item, i) => {
        const color = RISK_COLOR[item.risk_level] || RISK_COLOR.LOW
        const type  = item.detected_type || item.type || 'message'
        return (
          <button
            key={i}
            onClick={() => onSelect(item)}
            style={{
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 8, padding: '8px 10px',
              display: 'flex', alignItems: 'center', gap: 8,
              cursor: 'pointer', textAlign: 'left', transition: 'border-color .15s',
              width: '100%',
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border2)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
          >
            <span style={{ fontSize: 14, flexShrink: 0 }}>{TYPE_ICON[type] || '🔍'}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="mono" style={{
                fontSize: 11, color: 'var(--text)',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {item.input?.length > 35 ? item.input.slice(0, 35) + '…' : item.input}
              </div>
              <div style={{ fontSize: 10, color: 'var(--dim)', marginTop: 1 }}>
                Score: <span style={{ color }}>{item.risk_score}</span>
              </div>
            </div>
            <div style={{
              fontSize: 9, fontWeight: 700, color,
              background: `${color}18`, border: `1px solid ${color}40`,
              borderRadius: 4, padding: '2px 6px', flexShrink: 0,
            }}>
              {item.risk_level}
            </div>
          </button>
        )
      })}
    </div>
  )
}
