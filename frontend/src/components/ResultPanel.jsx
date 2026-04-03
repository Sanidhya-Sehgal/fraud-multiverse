import ScoreGauge from './ScoreGauge'

const TYPE_ICON = {
  phone: '📱',
  ip: '🧭',
  email: '✉️',
  upi: '💳',
  domain: '🌐',
  username: '👤',
  telegram: '📨',
  message: '💬',
}

const TYPE_LABEL = {
  phone: 'Phone Number',
  ip: 'IP Address',
  email: 'Email Address',
  upi: 'UPI ID',
  domain: 'Domain',
  username: 'Username',
  telegram: 'Telegram Handle',
  message: 'Message',
}

function Flag({ text, index }) {
  const isPositive = text.toLowerCase().includes('legitimate') ||
                     text.toLowerCase().includes('verified') ||
                     text.toLowerCase().includes('trusted') ||
                     text.toLowerCase().includes('safe') ||
                     text.toLowerCase().includes('no suspicious')
  return (
    <div className="fade-up" style={{
      animationDelay: `${index * 0.06}s`,
      display: 'flex', gap: 8, padding: '9px 12px',
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 8, marginBottom: 6, alignItems: 'flex-start',
    }}>
      <span style={{ color: isPositive ? 'var(--green)' : 'var(--red)', flexShrink: 0, fontSize: 12, marginTop: 1 }}>
        {isPositive ? '✓' : '▸'}
      </span>
      <span style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>{text}</span>
    </div>
  )
}

function MetaRow({ label, value }) {
  if (!value) return null
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
      <span style={{ fontSize: 12, color: 'var(--dim)' }}>{label}</span>
      <span className="mono" style={{ fontSize: 12, color: 'var(--text)' }}>{String(value)}</span>
    </div>
  )
}

export default function ResultPanel({ result, loading, onReport }) {
  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12 }}>
        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          border: '3px solid var(--border2)',
          borderTopColor: 'var(--cyan)',
        }} className="spin" />
        <span style={{ color: 'var(--muted)', fontSize: 13 }}>Analyzing…</span>
      </div>
    )
  }

  if (!result) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 8, textAlign: 'center', padding: 24 }}>
        <span style={{ fontSize: 48 }}>🔍</span>
        <p style={{ color: 'var(--muted)', fontSize: 14 }}>Enter a phone number, email, UPI ID, or paste a suspicious message</p>
        <p style={{ color: 'var(--dim)', fontSize: 12 }}>Results will appear here</p>
      </div>
    )
  }

  const risk = result.risk_level || 'LOW'
  const type = result.detected_type || result.type || 'message'

  return (
    <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%', overflowY: 'auto', paddingRight: 2 }}>

      {/* Score */}
      <div className="glass" style={{ padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <ScoreGauge score={result.risk_score || 0} riskLevel={risk} />

        {/* Input badge */}
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border2)',
          borderRadius: 8, padding: '8px 14px', width: '100%', textAlign: 'center',
        }}>
          <div style={{ fontSize: 10, color: 'var(--dim)', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            {TYPE_ICON[type]} {TYPE_LABEL[type]} Analyzed
          </div>
          <div className="mono" style={{ fontSize: 13, color: 'var(--cyan)', wordBreak: 'break-all' }}>
            {result.input?.length > 50 ? result.input.slice(0, 50) + '…' : result.input}
          </div>
        </div>

        {/* Scam category for messages */}
        {result.scam_category && result.scam_category !== 'Not detected' && (
          <div style={{
            background: 'rgba(244,63,94,.08)', border: '1px solid rgba(244,63,94,.25)',
            borderRadius: 6, padding: '6px 14px', fontSize: 12, color: 'var(--red)', fontWeight: 600,
          }}>
            🎯 {result.scam_category}
          </div>
        )}

        {/* ML confidence for messages */}
        {result.ml_confidence !== undefined && (
          <div style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 11, color: 'var(--dim)' }}>ML Model Confidence</span>
              <span className="mono" style={{ fontSize: 11, color: 'var(--cyan)' }}>{Math.round(result.ml_confidence * 100)}%</span>
            </div>
            <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: `${result.ml_confidence * 100}%`,
                background: result.ml_confidence > 0.6 ? 'var(--red)' : result.ml_confidence > 0.3 ? 'var(--yellow)' : 'var(--green)',
                borderRadius: 2,
                transition: 'width 1s ease',
              }} />
            </div>
          </div>
        )}
      </div>

      {/* Detection signals */}
      <div>
        <div style={{ fontSize: 11, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
          Detection Signals
        </div>
        {(result.flags || []).map((f, i) => <Flag key={i} text={f} index={i} />)}
      </div>

      {/* Metadata */}
      {result.metadata && Object.keys(result.metadata).length > 0 && (
        <div className="glass" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: 11, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
            Details
          </div>
          {Object.entries(result.metadata).map(([k, v]) =>
            v !== null && v !== undefined && v !== '' && (
              <MetaRow key={k} label={k.replace(/_/g, ' ')} value={typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v} />
            )
          )}
        </div>
      )}

      {/* URLs found */}
      {result.urls_found?.length > 0 && (
        <div>
          <div style={{ fontSize: 11, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6 }}>
            URLs Detected
          </div>
          {result.urls_found.map((url, i) => (
            <div key={i} className="mono" style={{
              fontSize: 11, color: 'var(--red)',
              background: 'rgba(244,63,94,.06)', border: '1px solid rgba(244,63,94,.2)',
              borderRadius: 5, padding: '4px 10px', marginBottom: 4, wordBreak: 'break-all',
            }}>{url}</div>
          ))}
        </div>
      )}

      {/* Safe tips */}
      {result.safe_tips?.length > 0 && (
        <div className="glass" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: 11, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
            What to Do
          </div>
          {result.safe_tips.map((tip, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, fontSize: 12, color: 'var(--muted)' }}>
              <span style={{ color: 'var(--cyan)', flexShrink: 0 }}>→</span>
              {tip}
            </div>
          ))}
        </div>
      )}

      {/* Report button */}
      {result.risk_level !== 'LOW' && (
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn-ghost" style={{ flex: 1, fontSize: 12 }} onClick={() => onReport && onReport(result)}>
            🚩 Report This
          </button>
          {result.report_url && (
            <a
              href={result.report_url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'transparent', border: '1px solid var(--border2)',
                color: 'var(--muted)', fontSize: 12, fontWeight: 500,
                padding: '6px 14px', borderRadius: 6, textDecoration: 'none',
                transition: 'all .2s',
              }}
            >
              📋 File on cybercrime.gov.in
            </a>
          )}
        </div>
      )}
    </div>
  )
}
