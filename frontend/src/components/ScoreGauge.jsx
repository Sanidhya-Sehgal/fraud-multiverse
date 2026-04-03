import { useEffect, useState } from 'react'

const RISK = {
  HIGH:    { color: '#f43f5e', label: '🚨 HIGH RISK',    glow: 'rgba(244,63,94,.3)'   },
  MEDIUM:  { color: '#f59e0b', label: '⚠️ MEDIUM RISK', glow: 'rgba(245,158,11,.3)'  },
  LOW:     { color: '#10b981', label: '✅ LOW RISK',     glow: 'rgba(16,185,129,.3)'  },
  INVALID: { color: '#64748b', label: '❓ INVALID',      glow: 'rgba(100,116,139,.3)' },
}

export default function ScoreGauge({ score = 0, riskLevel = 'LOW', animate = true }) {
  const [displayed, setDisplayed] = useState(animate ? 0 : score)
  const cfg = RISK[riskLevel] || RISK.LOW

  useEffect(() => {
    if (!animate) { setDisplayed(score); return }
    let cur = 0
    const step = () => {
      cur = Math.min(cur + Math.ceil((score - cur) / 5 + 1), score)
      setDisplayed(cur)
      if (cur < score) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [score, animate])

  const r   = 52
  const circ = 2 * Math.PI * r
  const arc  = (displayed / 100) * circ

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div style={{ position: 'relative', width: 144, height: 144 }}>
        <svg width="144" height="144" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="72" cy="72" r={r} fill="none" stroke="#1f2937" strokeWidth="10" />
          <circle
            cx="72" cy="72" r={r}
            fill="none"
            stroke={cfg.color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${arc} ${circ}`}
            style={{
              transition: 'stroke-dasharray .8s cubic-bezier(.4,0,.2,1)',
              filter: `drop-shadow(0 0 8px ${cfg.glow})`,
            }}
          />
        </svg>
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{
            fontSize: 38, fontWeight: 800, color: cfg.color,
            lineHeight: 1, fontFamily: 'system-ui',
          }}>
            {displayed}
          </span>
          <span style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>/100</span>
        </div>
      </div>

      <div className={`tag risk-${riskLevel.toLowerCase()}`} style={{ fontSize: 13, padding: '5px 16px' }}>
        {cfg.label}
      </div>
    </div>
  )
}
