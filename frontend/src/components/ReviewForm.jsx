import { useState } from 'react'
import { api } from '../lib/api.js'
import { PARASITES } from '../lib/parasites.js'

/** Human-in-the-loop review (FR-11): accept or reject, optionally correct the class and comment. */
export default function ReviewForm({ prediction, onSaved }) {
  const [name, setName] = useState(localStorage.getItem('ps_reviewer') || '')
  const [token, setToken] = useState(sessionStorage.getItem('ps_token') || '')
  const [corrected, setCorrected] = useState('')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)

  const submit = async (decision) => {
    if (!name.trim()) { setErr('Enter the reviewer name.'); return }
    setBusy(true); setErr(null)
    try {
      localStorage.setItem('ps_reviewer', name.trim())
      if (token) sessionStorage.setItem('ps_token', token)
      const updated = await api.review(prediction.prediction_id, {
        reviewer_name: name.trim(), decision, corrected_class: decision === 'rejected' && corrected ? corrected : null,
        comment: comment.trim() || null,
      }, token || undefined)
      setComment(''); setCorrected('')
      onSaved(updated)
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }

  return (
    <div>
      <label className="field">Reviewer name<input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Lab supervisor" /></label>
      <label className="field">Reviewer token (only if the server requires one)
        <input type="password" value={token} onChange={e => setToken(e.target.value)} autoComplete="off" /></label>
      <label className="field">If rejecting, correct class (optional)
        <select value={corrected} onChange={e => setCorrected(e.target.value)}>
          <option value="">- none -</option>
          {PARASITES.map(p => <option key={p.key} value={p.key}>{p.display_name}</option>)}
          <option value="no_parasite_detected">No parasite (artefact / debris)</option>
        </select></label>
      <label className="field">Comment<textarea rows={3} value={comment} onChange={e => setComment(e.target.value)}
        placeholder="Observations (no patient identifiers)" maxLength={2000} /></label>
      {err && <div className="alert error">{err}</div>}
      <div className="row">
        <button className="btn primary" disabled={busy} onClick={() => submit('accepted')}>✓ Accept AI suggestion</button>
        <button className="btn danger" disabled={busy} onClick={() => submit('rejected')}>✗ Reject</button>
      </div>
    </div>
  )
}
