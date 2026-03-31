import { useState, useEffect } from 'react'
import SearchPanel from './components/SearchPanel'
import GraphView   from './components/GraphView'
import FraudScore  from './components/FraudScore'
import { analyzeNode, checkHealth } from './utils/api'

function StatusDot({ online }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div className="pulse-dot" style={{
        width: 7, height: 7, borderRadius: '50%',
        background: online ? 'var(--accent-cyan)' : '#ff3b5c',
        boxShadow: online ? '0 0 6px var(--accent-cyan)' : '0 0 6px #ff3b5c',
      }} />
      <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--text-secondary)' }}>
        {online ? 'API LIVE' : 'MOCK MODE'}
      </span>
    </div>
  )
}

export default function App() {
  const [result,       setResult]      = useState(null)
  const [graphData,    setGraphData]   = useState(null)
  const [loading,      setLoading]     = useState(false)
  const [apiOnline,    setApiOnline]   = useState(null)
  const [error,        setError]       = useState(null)

  useEffect(() => {
    checkHealth()
      .then(() => setApiOnline(true))
      .catch(() => setApiOnline(false))
  }, [])

  const handleAnalyze = async (id) => {
    setLoading(true)
    setError(null)
    setResult(null)
    setGraphData(null)
    try {
      const data = await analyzeNode(id)
      setResult(data)
      setGraphData(data.graph_data)
    } catch (e) {
      setError('Analysis failed — is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-grid" style={{
      width: '100vw', height: '100vh',
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
    }}>
      {/* Scanline effect */}
      <div className="scanline" />

      {/* ── Top bar ───────────────────────────────────────────── */}
      <header style={{
        height: 52, flexShrink: 0,
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center',
        padding: '0 20px', gap: 16,
        position: 'relative', zIndex: 10,
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 6,
            background: 'linear-gradient(135deg, var(--accent-red), var(--accent-purple))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, boxShadow: '0 0 12px rgba(153,102,255,0.4)',
          }}>🌐</div>
          <div>
            <div style={{
              fontFamily: 'Syne', fontWeight: 800, fontSize: 15,
              color: 'var(--text-primary)', letterSpacing: '-0.01em',
            }}>
              Fraud<span style={{ color: 'var(--accent-cyan)' }}>Multiverse</span>
            </div>
            <div style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: 'var(--text-dim)', letterSpacing: '0.12em' }}>
              CROSS-PLATFORM SCAM DETECTION
            </div>
          </div>
        </div>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* Tech badges */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {['TigerGraph', 'FastAPI', 'Cytoscape.js'].map(t => (
            <div key={t} style={{
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              borderRadius: 5, padding: '3px 9px',
              fontFamily: 'JetBrains Mono', fontSize: 9,
              color: 'var(--text-secondary)', letterSpacing: '0.05em',
            }}>
              {t}
            </div>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />
        <StatusDot online={apiOnline} />
      </header>

      {/* ── Main layout ───────────────────────────────────────── */}
      <main style={{
        flex: 1, display: 'grid',
        gridTemplateColumns: '280px 1fr 280px',
        gap: 12, padding: 12,
        overflow: 'hidden',
        minHeight: 0,
      }}>

        {/* ── LEFT: Search + Scanner ─────────────────────────── */}
        <aside style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 12, padding: 16,
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          minHeight: 0,
        }}>
          <div style={{
            fontFamily: 'JetBrains Mono', fontSize: 9, color: 'var(--accent-cyan)',
            textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 14,
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span>⬡</span> Investigation Panel
          </div>
          <SearchPanel onAnalyze={handleAnalyze} loading={loading} />
        </aside>

        {/* ── CENTER: Graph ──────────────────────────────────── */}
        <section style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 12,
          position: 'relative', overflow: 'hidden',
          display: 'flex', flexDirection: 'column',
        }}>
          {/* Graph header */}
          <div style={{
            padding: '10px 16px',
            borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0,
          }}>
            <span style={{
              fontFamily: 'JetBrains Mono', fontSize: 9, color: 'var(--accent-purple)',
              textTransform: 'uppercase', letterSpacing: '0.15em',
            }}>
              ⬡ K-Hop Graph Traversal
            </span>
            {graphData && (
              <span style={{
                marginLeft: 'auto',
                fontFamily: 'JetBrains Mono', fontSize: 9, color: 'var(--text-dim)',
              }}>
                {graphData.nodes?.length}V · {graphData.edges?.length}E
              </span>
            )}
          </div>

          {/* Error banner */}
          {error && (
            <div style={{
              padding: '8px 16px',
              background: 'rgba(255,59,92,0.1)', borderBottom: '1px solid rgba(255,59,92,0.3)',
              fontFamily: 'DM Sans', fontSize: 12, color: 'var(--accent-red)',
            }}>
              ⚠ {error}
            </div>
          )}

          <div style={{ flex: 1, minHeight: 0 }}>
            <GraphView graphData={graphData} loading={loading} />
          </div>
        </section>

        {/* ── RIGHT: Score + Reasons ─────────────────────────── */}
        <aside style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 12, padding: 16,
          overflow: 'hidden', display: 'flex', flexDirection: 'column',
          minHeight: 0,
        }}>
          <div style={{
            fontFamily: 'JetBrains Mono', fontSize: 9, color: 'var(--accent-red)',
            textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 14,
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span>⬡</span> Risk Analysis
          </div>
          <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
            <FraudScore result={result} loading={loading} />
          </div>
        </aside>
      </main>

      {/* ── Footer ──────────────────────────────────────────────*/}
      <footer style={{
        height: 28, flexShrink: 0,
        borderTop: '1px solid var(--border)',
        display: 'flex', alignItems: 'center',
        padding: '0 20px', gap: 20,
        background: 'var(--bg-surface)',
      }}>
        {[
          { label: 'NODES', value: graphData?.nodes?.length ?? '—' },
          { label: 'EDGES', value: graphData?.edges?.length ?? '—' },
          { label: 'FRAUD SCORE', value: result ? `${result.fraud_score}/100` : '—' },
          { label: 'RISK', value: result?.risk_level ?? '—' },
        ].map(({ label, value }) => (
          <div key={label} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: 'var(--text-dim)', letterSpacing: '0.1em' }}>
              {label}:
            </span>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: 'var(--accent-cyan)' }}>
              {value}
            </span>
          </div>
        ))}
        <div style={{ flex: 1 }} />
        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: 'var(--text-dim)' }}>
          Hackathon Demo · TigerGraph + FastAPI + React
        </span>
      </footer>
    </div>
  )
}
