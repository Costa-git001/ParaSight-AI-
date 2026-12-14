import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ImageWithBoxes from '../components/ImageWithBoxes.jsx'
import ReviewForm from '../components/ReviewForm.jsx'
import { api, url } from '../lib/api.js'
import { pct } from '../lib/geometry.js'
import { byKey, colourOf, labelOf } from '../lib/parasites.js'

const ModelViewer = lazy(() => import('../components/ModelViewer.jsx'))

export default function Result() {
  const { id } = useParams()
  const [p, setP] = useState(null)
  const [err, setErr] = useState(null)
  const [boxes, setBoxes] = useState(true)
  const [sel, setSel] = useState(0)

  useEffect(() => { setP(null); api.get(id).then(setP).catch(e => setErr(e.message)) }, [id])
  if (err) return <div className="alert error">{err} <Link to="/history">Back to history</Link></div>
  if (!p) return <div className="card">Loading result...</div>

  const top = p.detections[sel] || p.detections[0]
  const mappedKey = top?.class_name
  const reviewed = p.status !== 'pending_review'

  return (
    <>
      <div className="row" style={{ marginBottom: '.8rem' }}>
        <h1 style={{ margin: 0 }}>Analysis result</h1>
        <span className={`status ${p.status}`}>{p.status.replace('_', ' ')}</span>
        <span className="spacer" />
        <a className="btn" href={url(p.report_url)} target="_blank" rel="noreferrer">⬇ PDF report</a>
        <a className="btn" href={url(`${p.report_url}?format=json`)} target="_blank" rel="noreferrer">JSON</a>
      </div>
      {p.is_demo_model && <div className="alert error small">This result came from the <b>demo detector</b> (rule-based placeholder), not a trained AI model. Use it only to try the workflow.</div>}

      <div className="grid two">
        <div className="card">
          <div className="row"><h2 style={{ margin: 0 }}>Image</h2><span className="spacer" />
            <label className="small row"><input type="checkbox" checked={boxes} onChange={e => setBoxes(e.target.checked)} /> show boxes</label></div>
          <div style={{ marginTop: '.6rem' }}>
            <ImageWithBoxes src={url(p.image_url)} detections={p.detections} roi={p.roi} imageWidth={p.image_width}
              imageHeight={p.image_height} showBoxes={boxes} selected={sel} onSelect={setSel} />
          </div>
          <p className="small muted">{p.original_filename || 'image'} - {p.image_width} x {p.image_height} px
            {p.roi ? ` - ROI ${p.roi.width} x ${p.roi.height} px (blue)` : ' - full image analysed'} - source: {p.source}</p>
          {p.quality.warnings.map(w => <div key={w} className="alert warn small">⚠ {w}</div>)}
        </div>

        <div className="card">
          <h2>Detection summary</h2>
          <div className={`alert ${p.low_confidence ? 'warn' : p.parasite_present ? 'info' : 'ok'}`}>{p.message}</div>
          <div className="grid tiles">
            <div className="tile"><div className="k">AI result</div><div className="v" style={{ fontSize: '1.15rem', color: colourOf(p.predicted_class) }}>{labelOf(p.predicted_class)}</div></div>
            <div className="tile"><div className="k">Confidence</div><div className="v">{pct(p.confidence_score)}</div></div>
            <div className="tile"><div className="k">Objects</div><div className="v">{p.detections.length}</div></div>
            <div className="tile"><div className="k">Inference</div><div className="v">{Math.round(p.processing_time_ms)} ms</div></div>
          </div>
          <h3 style={{ marginTop: '1rem' }}>Class scores (max per class)</h3>
          {Object.entries(p.class_scores).map(([k, v]) => (
            <div key={k} style={{ marginBottom: '.4rem' }}>
              <div className="row small"><span>{labelOf(k)}</span><span className="spacer" /><span>{pct(v)}</span></div>
              <div className="confbar"><div style={{ width: `${v * 100}%`, background: colourOf(k) }} /></div>
            </div>
          ))}
          <p className="small muted">Threshold {pct(p.threshold)} - model <code>{p.model_version}</code>. Confidence is a model score, not a probability of infection.</p>
          {p.detections.length > 0 && (
            <table className="list small"><thead><tr><th>#</th><th>Class</th><th>Conf.</th><th></th></tr></thead><tbody>
              {p.detections.map((d, i) => (
                <tr key={i} onClick={() => setSel(i)} style={{ cursor: 'pointer', background: i === sel ? '#10303a' : undefined }}>
                  <td>{i + 1}</td><td style={{ color: colourOf(d.class_name) }}>{labelOf(d.class_name)}</td><td>{pct(d.confidence)}</td>
                  <td>{d.above_threshold ? '' : <span className="badge warn">low</span>}</td></tr>))}
            </tbody></table>
          )}
        </div>
      </div>

      {mappedKey && byKey[mappedKey] && (
        <div className="card">
          <div className="row"><h2 style={{ margin: 0 }}>AI-mapped 3D model: {labelOf(mappedKey)}</h2><span className="spacer" />
            <Link className="btn" to={`/explorer/${mappedKey}`}>Open full 3D explorer →</Link></div>
          <p className="small muted">Compare the detected object with the reference morphology. Key features: {byKey[mappedKey].stages[0].features.map(f => f.label).join('; ')}.</p>
          <Suspense fallback={<div className="viewer compact" />}><ModelViewer parasiteKey={mappedKey} compact /></Suspense>
        </div>
      )}

      <div className="grid two">
        <div className="card">
          <h2>Human review</h2>
          {reviewed && <div className="alert ok small">This result has been reviewed ({p.status}). You can add another review if needed.</div>}
          <ReviewForm prediction={p} onSaved={setP} />
        </div>
        <div className="card">
          <h2>Review history</h2>
          {p.reviews.length === 0 && <p className="muted small">Not yet reviewed - this is an unconfirmed AI suggestion.</p>}
          {p.reviews.map(r => (
            <div key={r.review_id} className="tile" style={{ marginBottom: '.5rem' }}>
              <div className="row small"><span className={`status ${r.decision}`}>{r.decision}</span><b>{r.reviewer_name}</b>
                <span className="muted">{new Date(r.reviewed_at).toLocaleString()}</span></div>
              {r.corrected_class && <div className="small">Corrected class: {labelOf(r.corrected_class)}</div>}
              {r.comment && <div className="small">"{r.comment}"</div>}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
