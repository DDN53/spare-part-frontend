import React, { useState } from 'react'
import referralService from '../services/referralService'
import authService from '../services/authService'
import '../styles/AddCategory.css'

const AddRefCode = ({ onClose, onCreated }) => {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const currentUser = authService.getCurrentUser()
  if (!currentUser) {
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    const raw = String(code || '').trim()
    if (!raw) {
      setError('Please enter a referral code')
      return
    }

    const normalized = raw.replace(/\s+/g, '').toUpperCase()
    if (!/^[A-Z0-9]{2,32}$/.test(normalized)) {
      setError('Code must be 2-32 characters: letters and numbers only')
      return
    }

    setLoading(true)
    try {
      const res = await referralService.createReferral(normalized)
      if (!res || res.success === false) {
        setError(res?.message || 'Failed to create code')
      } else {
        setSuccess('Referral code saved')
        // notify other UI
        window.dispatchEvent(new Event('referral-changed'))
        if (typeof onCreated === 'function') onCreated(res.referral)
        // close after short delay
        setTimeout(() => {
          setLoading(false)
          if (typeof onClose === 'function') onClose()
        }, 800)
        return
      }
    } catch (err) {
      setError(err?.message || 'Request failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="add-category-modal" role="dialog" aria-modal="true">
      <div className="backdrop" onClick={() => onClose && onClose()} />
      <div className="dialog">
        <div className="dialog-header">
          <h2 id="add-cat-title">Create Referral Code</h2>
          <button className="icon-btn" onClick={() => onClose && onClose()} aria-label="Close">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="dialog-body" style={{ paddingTop: 12 }}>
          <div className="form-group">
            <label>Referral code</label>
            <input
              type="text"
              className="form-control"
              id="cat-name"
              placeholder="E.g. USER2025"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={32}
              autoFocus
            />
            <small style={{ color: 'var(--muted)', marginTop: 6 }}>
              Codes must be unique. Letters, numbers, - and _ allowed.
            </small>
          </div>

          {error && <div className="form-error" role="alert">{error}</div>}
          {success && <div className="alert alert-success" style={{ marginTop: 10 }}>{success}</div>}

          <div className="actions" style={{ marginTop: 16 }}>
            
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving…' : 'Save Code'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddRefCode;