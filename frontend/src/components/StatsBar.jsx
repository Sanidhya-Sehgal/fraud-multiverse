import { useEffect, useState } from 'react'
import { getStats } from '../utils/api'

export default function StatsBar() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    getStats().then(setStats).catch(() => {})
  }, [])

  const items = stats ? [
    { label: 'Phone DB',   value: stats.scam_numbers },
    { label: 'Email DB',   value: stats.scam_emails },
    { label: 'UPI DB',     value: stats.scam_upi },
    { label: 'Domain DB',  value: stats.scam_domains },
    { label: 'ML',         value: 'Active' },
  ] : []

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 16,
      padding: '0 10px', height: '100%',
    }}>
      {items.map(({ label, value }) => (
        <div key={label} style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: 'var(--card2)', border: '1px solid var(--border)',
          borderRadius: 99, padding: '4px 8px',
        }}>
          <span style={{ fontSize: 10, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</span>
          <span className="mono" style={{ fontSize: 10, color: 'var(--text)' }}>{value}</span>
        </div>
      ))}
      {stats && (
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 10, color: 'var(--dim)' }}>Engine:</span>
          <span style={{ fontSize: 10, color: 'var(--text)' }}>{stats.ml_model}</span>
        </div>
      )}
    </div>
  )
}
