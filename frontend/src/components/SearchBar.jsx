import { useState } from 'react'

const TABS = [
  { id: 'auto',    label: 'Auto',       placeholder: 'Enter phone, IP, email, UPI, domain, username, or message…' },
  { id: 'phone',   label: '📱 Phone',   placeholder: 'e.g. 9876543210 or +91-98765-43210' },
  { id: 'ip',      label: '🧭 IP',      placeholder: 'e.g. 8.8.8.8 or 1.1.1.1' },
  { id: 'email',   label: '✉️ Email',   placeholder: 'e.g. support@sbi-bank-alert.xyz' },
  { id: 'upi',     label: '💳 UPI',     placeholder: 'e.g. helpdesk@paytm or reward@ybl' },
  { id: 'domain',  label: '🌐 Domain',  placeholder: 'e.g. suspicious-alerts.xyz' },
  { id: 'username',label: '👤 Username',placeholder: 'e.g. @support_team_007 or helpdesk_kyc' },
  { id: 'message', label: '💬 Message', placeholder: 'Paste the full suspicious SMS or WhatsApp message here…' },
]

const EXAMPLES = {
  phone: [
    { label: 'Scam (in DB)',       value: '9999999999' },
    { label: 'Bulk prefix (TRAI)', value: '1400001234' },
    { label: 'Clean number',       value: '+91 98765 43210' },
  ],
  ip: [
    { label: 'Public DNS',         value: '8.8.8.8' },
    { label: 'Cloud DNS',          value: '1.1.1.1' },
    { label: 'Private LAN',        value: '192.168.1.1' },
  ],
  email: [
    { label: 'Phishing domain',    value: 'kyc@rbi-india-official.xyz' },
    { label: 'Domain spoof',       value: 'support@sbi-bank-alert.com' },
    { label: 'Trusted domain',     value: 'user@sbi.co.in' },
  ],
  upi: [
    { label: 'Scam keyword',       value: 'reward@ybl' },
    { label: 'Legit ID',           value: 'john@oksbi' },
    { label: 'Fake support',       value: 'helpdesk@upi' },
  ],
  domain: [
    { label: 'Possible phishing',  value: 'sbi-kyc-alert.xyz' },
    { label: 'Likely safe',        value: 'sbi.co.in' },
    { label: 'Suspicious style',   value: 'paytm-secure-verify.click' },
  ],
  username: [
    { label: 'Telegram handle',    value: '@helpdesk_kyc' },
    { label: 'Impersonation-like', value: 'rbi_support_fast' },
    { label: 'Generic user',       value: 'john_doe_91' },
  ],
  message: [
    { label: 'KYC scam',           value: 'Your SBI account KYC has expired. Update immediately at sbi-kyc-alert.com or your account will be blocked within 24 hours.' },
    { label: 'Lottery scam',       value: 'Congratulations! You have been selected as the lucky winner of Rs 25,00,000 in BSNL lucky draw. Call 9999999999 to claim your prize.' },
    { label: 'Safe message',       value: 'Your account XXXX1234 has been credited with Rs 5000 on 15-Jan. Available balance: Rs 23,450. -SBI' },
  ],
}

export default function SearchBar({ onSearch, loading }) {
  const [tab,    setTab]    = useState('auto')
  const [query,  setQuery]  = useState('')
  const [isArea, setIsArea] = useState(false)

  const currentTab = TABS.find(t => t.id === tab)

  const handleSubmit = () => {
    if (query.trim()) onSearch(query.trim(), tab === 'auto' ? null : tab)
  }

  const handleExample = (val) => {
    setQuery(val)
    // auto-expand textarea for long messages
    setIsArea(val.length > 80)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !isArea) { e.preventDefault(); handleSubmit() }
    if (e.key === 'Enter' && e.ctrlKey && isArea)    { e.preventDefault(); handleSubmit() }
  }

  const examples = EXAMPLES[tab] || []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Type tabs */}
      <div style={{ display: 'flex', gap: 4, background: 'var(--surface)', padding: 4, borderRadius: 10, border: '1px solid var(--border)' }}>
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); setQuery(''); setIsArea(false) }}
            style={{
              flex: 1, padding: '6px 4px', borderRadius: 7, border: 'none', cursor: 'pointer',
              fontSize: 11, fontWeight: 600, transition: 'all .15s',
              background: tab === t.id ? 'var(--card)' : 'transparent',
              color: tab === t.id ? 'var(--cyan)' : 'var(--dim)',
              boxShadow: tab === t.id ? '0 1px 3px rgba(0,0,0,.3)' : 'none',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Input */}
      <div style={{ position: 'relative' }}>
        {isArea || tab === 'message' ? (
          <textarea
            className="inp"
            rows={4}
            style={{ resize: 'vertical', lineHeight: 1.5, fontFamily: 'system-ui', paddingRight: 50 }}
            placeholder={currentTab.placeholder}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        ) : (
          <input
            className="inp"
            style={{ paddingRight: 50 }}
            placeholder={currentTab.placeholder}
            value={query}
            onChange={e => {
              setQuery(e.target.value)
              if (e.target.value.length > 80) setIsArea(true)
            }}
            onKeyDown={handleKeyDown}
          />
        )}
        {query.length > 0 && (
          <button
            onClick={() => { setQuery(''); setIsArea(false) }}
            style={{
              position: 'absolute', right: 10, top: 10,
              background: 'var(--border2)', border: 'none', color: 'var(--muted)',
              borderRadius: '50%', width: 20, height: 20, cursor: 'pointer', fontSize: 11,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >✕</button>
        )}
      </div>

      {/* Search button */}
      <button
        className="btn"
        style={{ width: '100%' }}
        onClick={handleSubmit}
        disabled={loading || !query.trim()}
      >
        {loading
          ? <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
              <span style={{ width:16,height:16,borderRadius:'50%',border:'2px solid rgba(255,255,255,.3)',borderTopColor:'#fff' }} className="spin" />
              Analyzing…
            </span>
          : '🔍 Analyze Now'
        }
      </button>

      {/* Quick examples */}
      {examples.length > 0 && (
        <div>
          <div style={{ fontSize: 10, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 6 }}>
            Try these examples
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {examples.map(ex => (
              <button
                key={ex.value}
                onClick={() => handleExample(ex.value)}
                style={{
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  borderRadius: 7, padding: '8px 12px',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  cursor: 'pointer', textAlign: 'left', transition: 'border-color .15s',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border2)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                <div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 1 }}>{ex.label}</div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--text)' }}>
                    {ex.value.length > 55 ? ex.value.slice(0, 55) + '…' : ex.value}
                  </div>
                </div>
                <span style={{ color: 'var(--dim)', marginLeft: 8 }}>→</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
