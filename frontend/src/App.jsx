import { useState, useEffect } from 'react'
import SearchBar    from './components/SearchBar'
import ResultPanel  from './components/ResultPanel'
import HistoryPanel from './components/HistoryPanel'
import StatsBar     from './components/StatsBar'
import ReportModal  from './components/ReportModal'
import { analyzeQuery, checkHealth } from './utils/api'

export default function App() {
  const [result,      setResult]      = useState(null)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState(null)
  const [history,     setHistory]     = useState([])
  const [apiOnline,   setApiOnline]   = useState(null)
  const [reporting,   setReporting]   = useState(null)
  const [leftTab,     setLeftTab]     = useState('search') // 'search' | 'history'

  useEffect(() => {
    checkHealth()
      .then(() => setApiOnline(true))
      .catch(() => setApiOnline(false))
  }, [])

  const handleSearch = async (query, type) => {
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const data = await analyzeQuery(query, type)
      setResult(data)
      setHistory(prev => [data, ...prev.filter(h => h.input !== data.input)].slice(0, 20))
    } catch (e) {
      const msg = e.response?.data?.detail || e.message || 'Analysis failed'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  const riskColor = !result ? 'var(--blue)'
    : result.risk_level === 'HIGH'   ? 'var(--red)'
    : result.risk_level === 'MEDIUM' ? 'var(--yellow)'
    : 'var(--green)'

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <div className="topbar-logo">FM</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.1 }}>Fraud Multiverse</div>
            <div style={{ fontSize: 11, color: 'var(--dim)' }}>Live trust checks for digital identities</div>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <StatsBar />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className={apiOnline ? 'pulse' : ''} style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: apiOnline === null ? 'var(--dim)' : apiOnline ? 'var(--green)' : 'var(--red)',
          }} />
          <span className="mono" style={{ fontSize: 10, color: 'var(--muted)' }}>
            {apiOnline === null ? 'connecting' : apiOnline ? 'api online' : 'api offline'}
          </span>
        </div>
      </header>

      <main className="layout">
        <aside className="glass panel left-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          {/* Tab switcher */}
          <div style={{
            display: 'flex', borderBottom: '1px solid var(--border)',
            flexShrink: 0,
          }}>
            {[['search', 'Search'], ['history', `History${history.length ? ` (${history.length})` : ''}`]].map(([id, label]) => (
              <button key={id} onClick={() => setLeftTab(id)} style={{
                flex: 1, padding: '10px 0', border: 'none', cursor: 'pointer',
                background: 'transparent', fontSize: 12, fontWeight: 600,
                color: leftTab === id ? 'var(--text)' : 'var(--dim)',
                borderBottom: leftTab === id ? '2px solid #191919' : '2px solid transparent',
                transition: 'all .15s',
              }}>
                {label}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflow: 'auto', padding: 16, minHeight: 0 }}>
            {leftTab === 'search' ? (
              <SearchBar onSearch={handleSearch} loading={loading} />
            ) : (
              <HistoryPanel
                history={history}
                onSelect={item => { setResult(item); setLeftTab('search') }}
              />
            )}
          </div>
        </aside>

        <section className="glass panel center-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          {/* Center header */}
          <div style={{
            padding: '10px 16px', borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
          }}>
            <span className="mono" style={{ fontSize: 10, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Analysis Report
            </span>
            {result && (
              <>
                <div style={{ width: 1, height: 14, background: 'var(--border)' }} />
                <span className="mono" style={{ fontSize: 10, color: riskColor }}>
                  Score: {result.risk_score}/100 · {result.risk_level}
                </span>
              </>
            )}
          </div>

          {/* Error */}
          {error && (
            <div style={{
              padding: '10px 16px', fontSize: 13, color: 'var(--red)',
              background: 'rgba(220,38,38,.08)', borderBottom: '1px solid rgba(220,38,38,.2)',
              flexShrink: 0,
            }}>
              {error} - backend request failed
            </div>
          )}

          {/* Main content area */}
          <div style={{ flex: 1, overflow: 'auto', padding: 20, minHeight: 0 }}>
            {!result && !loading && !error && (
              <div style={{
                height: '100%', display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center', gap: 16, textAlign: 'center',
              }}>
                <div style={{ fontSize: 34 }}>Shielded Lookup</div>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)' }}>
                  Minimal, fast, structured risk checks
                </h2>
                <p style={{ color: 'var(--muted)', fontSize: 14, maxWidth: 420, lineHeight: 1.6 }}>
                  Detect risk signals across phone number, IP address, email, UPI ID, domain, username, and messages with live API enrichments.
                </p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
                  {[
                    { icon: 'Phone', label: 'Phone', desc: 'Fraud db + telecom heuristics' },
                    { icon: 'IP', label: 'IP', desc: 'Geo + ASN + routing checks' },
                    { icon: 'Email', label: 'Email', desc: 'Validation + spoofing signals' },
                    { icon: 'UPI', label: 'UPI', desc: 'Handle + impersonation checks' },
                    { icon: 'Domain', label: 'Domain', desc: 'RDAP + infrastructure checks' },
                    { icon: 'User', label: 'Username', desc: 'Sherlock-style social scan' },
                  ].map(({ icon, label, desc }) => (
                    <div key={label} style={{
                      background: 'var(--card2)', border: '1px solid var(--border)',
                      borderRadius: 10, padding: '12px 16px', width: 160, textAlign: 'center',
                    }}>
                      <div className="mono" style={{ fontSize: 11, color: 'var(--dim)', marginBottom: 6 }}>{icon}</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 3 }}>{label}</div>
                      <div style={{ fontSize: 11, color: 'var(--dim)' }}>{desc}</div>
                    </div>
                  ))}
                </div>
                <div style={{
                  marginTop: 8, padding: '10px 18px',
                  background: '#f5f5f4', border: '1px solid var(--border)',
                  borderRadius: 8, fontSize: 12, color: 'var(--muted)',
                }}>
                  Auto-detection first, then source-specific enrichment and graph storage.
                </div>
              </div>
            )}

            {(result || loading) && (
              <ResultPanel
                result={result}
                loading={loading}
                onReport={r => setReporting(r)}
              />
            )}
          </div>
        </section>

        <aside className="glass panel right-panel" style={{ display: 'flex', flexDirection: 'column', overflow: 'auto' }}>
          <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <span className="mono" style={{ fontSize: 10, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Guidance
            </span>
          </div>

          <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
            {/* Emergency helplines */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 11, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
                Emergency Helplines
              </div>
              {[
                { num: '1930',            label: 'Cyber Crime Helpline',   color: 'var(--red)'    },
                { num: '14440',           label: 'TRAI (Spam calls)',      color: 'var(--yellow)' },
                { num: '1909',            label: 'DND Violations',         color: 'var(--blue)'   },
                { num: '155260',          label: 'RBI Banking Fraud',      color: 'var(--purple)' },
              ].map(({ num, label, color }) => (
                <div key={num} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  background: 'var(--card2)', border: '1px solid var(--border)',
                  borderRadius: 8, padding: '8px 12px', marginBottom: 5,
                }}>
                  <span className="mono" style={{ fontSize: 15, fontWeight: 800, color }}>{num}</span>
                  <span style={{ fontSize: 11, color: 'var(--muted)' }}>{label}</span>
                </div>
              ))}
            </div>

            {/* Report portals */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 11, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
                Report Portals
              </div>
              {[
                { label: 'cybercrime.gov.in',           href: 'https://cybercrime.gov.in',                                           desc: 'National Cyber Crime Portal' },
                { label: 'sancharsaathi.gov.in',        href: 'https://sancharsaathi.gov.in',                                        desc: 'Sanchar Saathi (telecom fraud)' },
                { label: 'sachet.rbi.org.in',           href: 'https://sachet.rbi.org.in',                                           desc: 'RBI Sachet (financial fraud)' },
                { label: 'TRAI DND App',                href: 'https://play.google.com/store/apps/details?id=com.trai.dnd',           desc: 'Report spam calls/SMS' },
              ].map(({ label, href, desc }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" style={{
                  display: 'block', textDecoration: 'none',
                  background: 'var(--card2)', border: '1px solid var(--border)',
                  borderRadius: 8, padding: '8px 12px', marginBottom: 5,
                  transition: 'border-color .15s',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = '#a8a29e'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                >
                  <div style={{ fontSize: 12, color: 'var(--text)', fontWeight: 700 }}>{label} ↗</div>
                  <div style={{ fontSize: 11, color: 'var(--dim)', marginTop: 1 }}>{desc}</div>
                </a>
              ))}
            </div>

            {/* Common scam types */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 11, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
                Common Scam Tactics
              </div>
              {[
                { title: 'KYC Expiry Scam',     desc: 'Fake messages saying your Aadhaar/bank KYC has expired. Real banks NEVER send links for KYC.', color: 'var(--red)'    },
                { title: 'OTP Phishing',         desc: 'Scammers call pretending to be bank agents asking for OTP. Never share OTP with anyone.', color: 'var(--red)'    },
                { title: 'Fake Lottery/Prize',   desc: '"You won Rs X" — legitimate contests don\'t ask for fees to claim prizes.', color: 'var(--yellow)' },
                { title: 'Job Scam',             desc: 'Work-from-home jobs asking for registration fees. Legitimate employers never charge for hiring.', color: 'var(--yellow)' },
                { title: 'Investment Scam',      desc: '"Guaranteed returns" don\'t exist. High returns always mean high risk.', color: 'var(--yellow)' },
                { title: 'Delivery Scam',        desc: 'Fake courier messages asking for customs/clearance fees. Verify directly with the courier company.', color: 'var(--blue)'   },
              ].map(({ title, desc, color }) => (
                <div key={title} style={{
                  borderLeft: `3px solid ${color}`,
                  padding: '8px 10px', marginBottom: 8,
                  background: 'var(--card2)', borderRadius: '0 6px 6px 0',
                }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color, marginBottom: 2 }}>{title}</div>
                  <div style={{ fontSize: 11, color: 'var(--dim)', lineHeight: 1.5 }}>{desc}</div>
                </div>
              ))}
            </div>

            {/* Golden rules */}
            <div>
              <div style={{ fontSize: 11, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
                Golden Rules
              </div>
              {[
                'Never share OTP, PIN, or password with anyone',
                'Banks never ask for credentials over phone/SMS',
                'Verify callers through official website numbers',
                'No legitimate prize requires advance payment',
                'Government schemes are never announced via SMS',
                'Report fraud immediately — call 1930',
              ].map((rule, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, fontSize: 12, color: 'var(--muted)', alignItems: 'flex-start' }}>
                  <span style={{ color: 'var(--green)', flexShrink: 0, fontSize: 13 }}>•</span>
                  {rule}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </main>

      <footer className="footerbar">
        {result && [
          { k: 'TYPE',  v: result.detected_type || result.type },
          { k: 'SCORE', v: `${result.risk_score}/100` },
          { k: 'RISK',  v: result.risk_level },
          { k: 'FLAGS', v: result.flags?.length },
        ].map(({ k, v }) => (
          <div key={k} style={{ display: 'flex', gap: 5 }}>
            <span className="mono" style={{ fontSize: 9, color: 'var(--dim)', letterSpacing: '0.1em' }}>{k}:</span>
            <span className="mono" style={{ fontSize: 9, color: 'var(--text)' }}>{v}</span>
          </div>
        ))}
        <span className="mono" style={{ marginLeft: 'auto', fontSize: 9, color: 'var(--dim)' }}>
          ML + rules + live OSINT + graph memory
        </span>
      </footer>

      {/* Report modal */}
      {reporting && <ReportModal result={reporting} onClose={() => setReporting(null)} />}
    </div>
  )
}
