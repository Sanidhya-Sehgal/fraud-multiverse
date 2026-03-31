import { useState } from 'react'
import { scanMessage } from '../utils/api'

export default function MessageScanner() {
  const [msg, setMsg]       = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleScan = async () => {
    if (!msg.trim()) return
    setLoading(true)
    try {
      const r = await scanMessage(msg)
      setResult(r)
    } catch (e) {
      setResult({ error: 'Scan failed', scam_probability: 0, risk_level: 'LOW', matched_keywords: [] })
    } finally {
      setLoading(false)
    }
  }

  const prob = result?.scam_probability ?? 0
  const level = result?.risk_level ?? 'LOW'
  const barColor = level === 'HIGH' ? 'var(--accent-red)'
                  : level === 'MEDIUM' ? 'var(--accent-yellow)'
                  : 'var(--accent-cyan)'

  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: 12, padding: 16,
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12,
      }}>
        <span style={{ fontSize: 14 }}>✉️</span>
        <span style={{
          fontFamily: 'Syne', fontWeight: 700, fontSize: 12,
          color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em',
        }}>
          Message Scanner
        </span>
      </div>

      <textarea
        className="fm-input"
        style={{ minHeight: 80, resize: 'vertical', fontFamily: 'DM Sans', fontSize: 12, lineHeight: 1.5 }}
        placeholder="Paste suspicious message here…"
        value={msg}
        onChange={e => setMsg(e.target.value)}
        onKeyDown={e => e.ctrlKey && e.key === 'Enter' && handleScan()}
      />

      <button
        className="fm-btn"
        style={{ width: '100%', marginTop: 8 }}
        onClick={handleScan}
        disabled={loading || !msg.trim()}
      >
        {loading ? <><span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Scanning…</> : 'Scan Message'}
      </button>

      {result && !result.error && (
        <div className="fade-up" style={{ marginTop: 12 }}>
          {/* Probability bar */}
          <div style={{ marginBottom: 10 }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between', marginBottom: 5,
            }}>
              <span style={{ color: 'var(--text-dim)', fontFamily: 'JetBrains Mono', fontSize: 10, textTransform: 'uppercase' }}>
                Scam Probability
              </span>
              <span style={{ color: barColor, fontFamily: 'JetBrains Mono', fontSize: 12, fontWeight: 600 }}>
                {Math.round(prob * 100)}%
              </span>
            </div>
            <div style={{
              height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden',
            }}>
              <div style={{
                height: '100%', width: `${prob * 100}%`,
                background: barColor,
                borderRadius: 3,
                transition: 'width 0.6s ease',
                boxShadow: `0 0 8px ${barColor}`,
              }} />
            </div>
          </div>

          {/* Risk badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: `${barColor}18`, border: `1px solid ${barColor}44`,
            borderRadius: 6, padding: '4px 12px', marginBottom: 10,
          }}>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, fontWeight: 700, color: barColor }}>
              {level} RISK
            </span>
          </div>

          {/* Matched keywords */}
          {result.matched_keywords?.length > 0 && (
            <div>
              <div style={{
                color: 'var(--text-dim)', fontFamily: 'JetBrains Mono', fontSize: 9,
                textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 6,
              }}>
                Flagged Keywords
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {result.matched_keywords.map(kw => (
                  <span key={kw} style={{
                    background: 'rgba(255,59,92,0.12)', border: '1px solid rgba(255,59,92,0.3)',
                    color: 'var(--accent-red)', borderRadius: 4,
                    padding: '2px 8px', fontFamily: 'JetBrains Mono', fontSize: 10,
                  }}>
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
