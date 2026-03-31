import { useEffect, useState } from 'react'

const RISK_CONFIG = {
  HIGH:   { color: 'var(--accent-red)',    glow: 'glow-red',    bg: 'rgba(255,59,92,0.08)',    icon: '🚨' },
  MEDIUM: { color: 'var(--accent-yellow)', glow: 'glow-yellow', bg: 'rgba(255,193,50,0.08)',   icon: '⚠️' },
  LOW:    { color: 'var(--accent-cyan)',   glow: 'glow-blue',   bg: 'rgba(0,229,200,0.08)',    icon: '✅' },
}

function AnimatedScore({ target }) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    let frame, current = 0
    const step = () => {
      current = Math.min(current + Math.ceil((target - current) / 6 + 1), target)
      setDisplay(current)
      if (current < target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])
  return display
}

function ScoreRing({ score, riskLevel }) {
  const cfg = RISK_CONFIG[riskLevel] || RISK_CONFIG.LOW
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const dash = (score / 100) * circumference

  return (
    <div className={`relative glass rounded-2xl p-6 ${cfg.glow} fade-up`}
         style={{ background: cfg.bg, border: `1px solid ${cfg.color}44` }}>
      <div className="flex flex-col items-center gap-4">
        <div className="relative" style={{ width: 140, height: 140 }}>
          <svg width="140" height="140" className="rotate-[-90deg]">
            <circle cx="70" cy="70" r={radius}
              fill="none" stroke="var(--border)" strokeWidth="8" />
            <circle cx="70" cy="70" r={radius}
              fill="none"
              stroke={cfg.color}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circumference}`}
              style={{ transition: 'stroke-dasharray 1s ease', filter: `drop-shadow(0 0 6px ${cfg.color})` }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span style={{
              fontFamily: 'Syne, sans-serif',
              fontSize: 38,
              fontWeight: 800,
              color: cfg.color,
              lineHeight: 1,
            }}>
              <AnimatedScore target={score} />
            </span>
            <span style={{ color: 'var(--text-dim)', fontFamily: 'JetBrains Mono', fontSize: 10 }}>
              /100
            </span>
          </div>
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: `${cfg.color}18`,
          border: `1px solid ${cfg.color}44`,
          borderRadius: 8, padding: '6px 16px',
        }}>
          <span style={{ fontSize: 18 }}>{cfg.icon}</span>
          <span style={{
            fontFamily: 'Syne', fontWeight: 700, fontSize: 15,
            color: cfg.color, letterSpacing: '0.1em',
          }}>
            {riskLevel} RISK
          </span>
        </div>
      </div>
    </div>
  )
}

function ReasonItem({ reason, index }) {
  return (
    <div className="fade-up" style={{ animationDelay: `${index * 0.1}s` }}>
      <div style={{
        display: 'flex', gap: 10, alignItems: 'flex-start',
        padding: '10px 12px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        marginBottom: 6,
      }}>
        <span style={{ color: 'var(--accent-red)', marginTop: 1, flexShrink: 0 }}>▸</span>
        <span style={{ color: 'var(--text-secondary)', fontFamily: 'DM Sans', fontSize: 13, lineHeight: 1.5 }}>
          {reason}
        </span>
      </div>
    </div>
  )
}

function NodeLegend({ graphData }) {
  if (!graphData?.nodes) return null
  const counts = graphData.nodes.reduce((acc, n) => {
    acc[n.type] = (acc[n.type] || 0) + 1
    return acc
  }, {})
  const icons = { Phone: '📱', UPI: '💳', Telegram: '✈️', Device: '🖥️' }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {Object.entries(counts).map(([type, count]) => (
        <div key={type} style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          borderRadius: 6, padding: '4px 10px',
          display: 'flex', gap: 5, alignItems: 'center',
        }}>
          <span style={{ fontSize: 12 }}>{icons[type] || '⬡'}</span>
          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: 'var(--text-secondary)' }}>
            {type}
          </span>
          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: 'var(--accent-cyan)' }}>
            ×{count}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function FraudScore({ result, loading }) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
        <span style={{ color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono', fontSize: 12 }}>
          Calculating risk…
        </span>
      </div>
    )
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 px-4 text-center">
        <div style={{ fontSize: 40 }}>🔍</div>
        <p style={{ color: 'var(--text-secondary)', fontFamily: 'DM Sans', fontSize: 14 }}>
          Run analysis to see risk score
        </p>
        <p style={{ color: 'var(--text-dim)', fontFamily: 'JetBrains Mono', fontSize: 11 }}>
          K-hop traversal + rule engine
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 overflow-y-auto fade-up" style={{ paddingRight: 2 }}>
      {/* Score ring */}
      <ScoreRing score={result.fraud_score} riskLevel={result.risk_level} />

      {/* ID badge */}
      <div style={{
        background: 'var(--bg-surface)', border: '1px solid var(--border)',
        borderRadius: 8, padding: '8px 12px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span style={{ color: 'var(--text-dim)', fontFamily: 'JetBrains Mono', fontSize: 10, textTransform: 'uppercase' }}>
          Analyzed ID
        </span>
        <span style={{ color: 'var(--accent-cyan)', fontFamily: 'JetBrains Mono', fontSize: 12, fontWeight: 600 }}>
          {result.id}
        </span>
      </div>

      {/* Reasons */}
      <div>
        <div style={{
          color: 'var(--text-dim)', fontFamily: 'JetBrains Mono', fontSize: 10,
          textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8,
        }}>
          Risk Factors
        </div>
        {result.reasons.map((r, i) => <ReasonItem key={i} reason={r} index={i} />)}
      </div>

      {/* Node stats */}
      {result.graph_data && (
        <div>
          <div style={{
            color: 'var(--text-dim)', fontFamily: 'JetBrains Mono', fontSize: 10,
            textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8,
          }}>
            Graph Nodes
          </div>
          <NodeLegend graphData={result.graph_data} />
          <div style={{ color: 'var(--text-dim)', fontFamily: 'JetBrains Mono', fontSize: 10, marginTop: 8 }}>
            {result.graph_data.nodes?.length} nodes · {result.graph_data.edges?.length} edges
          </div>
        </div>
      )}
    </div>
  )
}
