import { useEffect, useState } from 'react'
import { getStats } from '../utils/api'

export default function StatsBar() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    getStats().then(setStats).catch(() => {})
  }, [])

  const items = stats ? [
    { label: 'Phone DB',   value: stats.scam_numbers, icon: '📱' },
    { label: 'Email DB',   value: stats.scam_emails,  icon: '✉️' },
    { label: 'UPI DB',     value: stats.scam_upi,     icon: '💳' },
    { label: 'Domains',    value: stats.scam_domains,  icon: '🌐' },
    { label: 'ML Engine',  value: 'Active',            icon: '🤖' },
  ] : []

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 16,
      padding: '0 20px', height: '100%',
    }}>
      {items.map(({ label, value, icon }) => (
        <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12 }}>{icon}</span>
          <span style={{ fontSize: 10, color: 'var(--dim)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}:</span>
          <span className="mono" style={{ fontSize: 10, color: 'var(--cyan)' }}>{value}</span>
        </div>
      ))}
      {stats && (
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 10, color: 'var(--dim)' }}>Engine:</span>
          <span style={{ fontSize: 10, color: 'var(--green)' }}>{stats.ml_model}</span>
        </div>
      )}
    </div>
  )
}
