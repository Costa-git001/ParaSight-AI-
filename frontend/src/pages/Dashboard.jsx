import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api.js'
import { labelOf, PARASITES } from '../lib/parasites.js'

export default function Dashboard({ health }) {
  const [stats, setStats] = useState(null)
  useEffect(() => { api.stats().then(setStats).catch(() => {}) }, [])
  return (
    <>
      <section className="hero">
        <h1>ParaSight AI</h1>
        <p>AI-assisted identification of intestinal parasites in stool microscopy images - <b>Giardia lamblia</b>,
          {' '}<b>Entamoeba histolytica</b> and <b>Cryptosporidium</b> - linked to interactive 3D morphology models and a
          virtual laboratory for parasitology training.</p>
        <div className="row">
          <Link className="btn primary" to="/analyze">Analyse a microscope image</Link>
          <Link className="btn" to="/lab">Start virtual lab</Link>
          <Link className="btn" to="/explorer">Explore 3D parasites</Link>
        </div>
      </section>
      <div className="grid tiles">
        <Tile k="Analyses" v={stats?.total ?? '-'} />
        <Tile k="Awaiting review" v={stats?.pending_review ?? '-'} />
        <Tile k="Accepted" v={stats?.accepted ?? '-'} />
        <Tile k="Rejected" v={stats?.rejected ?? '-'} />
        <Tile k="Mean inference" v={stats?.mean_processing_time_ms ? `${Math.round(stats.mean_processing_time_ms)} ms` : '-'} />
      </div>
      <div className="grid two" style={{ marginTop: '1rem' }}>
        <div className="card">
          <h2>How it works</h2>
          <ol className="small">
            <li>Capture a microscope field with a phone/webcam or upload an image; optionally drag to select a region.</li>
            <li>The YOLOv8 model localises parasites and returns class, confidence and bounding boxes.</li>
            <li>Low-confidence results are flagged for manual review; every result stays <i>preliminary</i>.</li>
            <li>Each detection opens the matching 3D model with its life stages and diagnostic features.</li>
            <li>A reviewer accepts or rejects the suggestion; a PDF report links image, prediction and review.</li>
          </ol>
        </div>
        <div className="card">
          <h2>Detections by class</h2>
          {stats && Object.keys(stats.by_class).length ? (
            <ul className="small">{Object.entries(stats.by_class).map(([k, v]) => <li key={k}>{labelOf(k)}: {v}</li>)}</ul>
          ) : <p className="muted small">No positive detections yet.</p>}
          <h2 style={{ marginTop: '1rem' }}>Model</h2>
          <p className="small muted">{health?.offline ? 'Backend offline - start it with `uvicorn app.main:app`.' : health?.model_version || '...'}</p>
        </div>
      </div>
      <div className="grid three">
        {PARASITES.map(p => (
          <Link key={p.key} to={`/explorer/${p.key}`} className="card" style={{ textDecoration: 'none', color: 'inherit', borderColor: p.accent }}>
            <h2 style={{ color: p.accent }}>{p.display_name}</h2>
            <p className="small muted">{p.disease} - {p.stages.map(s => s.label).join(', ')}</p>
            <p className="small">{p.stages[0].summary}</p>
          </Link>
        ))}
      </div>
    </>
  )
}

const Tile = ({ k, v }) => <div className="tile"><div className="v">{v}</div><div className="k">{k}</div></div>
