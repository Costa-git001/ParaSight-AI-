import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, url } from '../lib/api.js'
import { pct } from '../lib/geometry.js'
import { labelOf } from '../lib/parasites.js'

const PAGE = 20

export default function History() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [err, setErr] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    api.list({ status: status || undefined, limit: PAGE, offset: page * PAGE }).then(setData).catch(e => setErr(e.message))
  }, [status, page, reload])

  const del = async (id) => {
    if (!window.confirm('Delete this record and its stored image permanently?')) return
    try { await api.remove(id, sessionStorage.getItem('ps_token') || undefined); setReload(r => r + 1) } catch (e) { setErr(e.message) }
  }

  return (
    <div className="card">
      <div className="row"><h2 style={{ margin: 0 }}>History & review queue</h2><span className="spacer" />
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(0) }}>
          <option value="">All</option><option value="pending_review">Pending review</option>
          <option value="accepted">Accepted</option><option value="rejected">Rejected</option>
        </select></div>
      {err && <div className="alert error">{err}</div>}
      {!data ? <p>Loading...</p> : data.items.length === 0 ? <p className="muted">No records yet. <Link to="/analyze">Analyse an image</Link>.</p> : (
        <div style={{ overflowX: 'auto' }}>
          <table className="list">
            <thead><tr><th></th><th>Date</th><th>AI result</th><th>Conf.</th><th>Status</th><th>Model</th><th></th></tr></thead>
            <tbody>{data.items.map(p => (
              <tr key={p.prediction_id}>
                <td><Link to={`/results/${p.prediction_id}`}><img src={url(p.image_url)} alt="" loading="lazy" /></Link></td>
                <td className="small">{new Date(p.created_at).toLocaleString()}<br /><span className="muted">{p.uploader_name || '-'} - {p.source}</span></td>
                <td>{labelOf(p.predicted_class)} {p.low_confidence && <span className="badge warn">low</span>}</td>
                <td>{pct(p.confidence_score)}</td>
                <td><span className={`status ${p.status}`}>{p.status.replace('_', ' ')}</span></td>
                <td className="small muted">{p.is_demo_model ? 'demo' : p.model_version}</td>
                <td className="row"><Link className="btn sm" to={`/results/${p.prediction_id}`}>Open</Link>
                  <button className="btn sm danger" onClick={() => del(p.prediction_id)}>Delete</button></td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
      {data && data.total > PAGE && (
        <div className="row" style={{ marginTop: '.8rem' }}>
          <button className="btn sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</button>
          <span className="small muted">Page {page + 1} of {Math.ceil(data.total / PAGE)}</span>
          <button className="btn sm" disabled={(page + 1) * PAGE >= data.total} onClick={() => setPage(p => p + 1)}>Next →</button>
        </div>
      )}
    </div>
  )
}
