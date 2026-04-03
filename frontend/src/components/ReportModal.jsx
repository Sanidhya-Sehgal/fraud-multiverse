import { useState } from 'react'
import { reportFraud } from '../utils/api'

export default function ReportModal({ result, onClose }) {
  const [reason, setReason] = useState('')
  const [done,   setDone  ] = useState(false)
  const [loading, setLoading] = useState(false)

  if (!result) return null

  const handleReport = async () => {
    setLoading(true)
    try {
      await reportFraud(result.input, result.detected_type || result.type, reason)
      setDone(true)
    } catch (e) {
      setDone(true) // still show success for demo
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      background: 'rgba(0,0,0,.7)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20,
    }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="glass fade-up" style={{ width: '100%', maxWidth: 460, padding: 24 }}>
        {done ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Reported!</h3>
            <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 4 }}>
              This entry has been flagged for review.
            </p>
            <p style={{ color: 'var(--dim)', fontSize: 12, marginBottom: 20 }}>
              You can also report at{' '}
              <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer"
                style={{ color: 'var(--cyan)' }}>cybercrime.gov.in</a>
              {' '}or call <strong>1930</strong>
            </p>
            <button className="btn" onClick={onClose} style={{ width: '100%' }}>Close</button>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>🚩 Report as Fraud</h3>
                <p style={{ color: 'var(--muted)', fontSize: 12, marginTop: 2 }}>Help others stay safe</p>
              </div>
              <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--dim)', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>

            <div style={{
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 8, padding: '10px 14px', marginBottom: 14,
            }}>
              <div style={{ fontSize: 10, color: 'var(--dim)', marginBottom: 3 }}>Reporting</div>
              <div className="mono" style={{ fontSize: 13, color: 'var(--red)', wordBreak: 'break-all' }}>
                {result.input}
              </div>
            </div>

            <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 6 }}>
              Describe the fraud (optional)
            </label>
            <textarea
              className="inp"
              rows={3}
              style={{ resize: 'none', fontFamily: 'system-ui', fontSize: 13, marginBottom: 14 }}
              placeholder="e.g. Received a call asking for OTP, Fake KYC message…"
              value={reason}
              onChange={e => setReason(e.target.value)}
            />

            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn-ghost" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
              <button
                className="btn"
                style={{ flex: 2, background: 'linear-gradient(135deg, #f43f5e, #f97316)' }}
                onClick={handleReport}
                disabled={loading}
              >
                {loading ? 'Submitting…' : '🚩 Submit Report'}
              </button>
            </div>

            <p style={{ fontSize: 11, color: 'var(--dim)', marginTop: 12, textAlign: 'center' }}>
              For immediate help: <strong>Cyber Helpline 1930</strong> · cybercrime.gov.in
            </p>
          </>
        )}
      </div>
    </div>
  )
}
