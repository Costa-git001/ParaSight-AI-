import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ModelViewer from '../components/ModelViewer.jsx'
import { byKey, PARASITES } from '../lib/parasites.js'

export default function Explorer() {
  const { parasite } = useParams()
  const nav = useNavigate()
  const key = byKey[parasite] ? parasite : PARASITES[2].key
  const info = byKey[key]
  const [stage, setStage] = useState(info.stages[0].key)
  const [highlight, setHighlight] = useState(null)
  const [internal, setInternal] = useState(true)
  const [opacity, setOpacity] = useState(0.35)
  const [rotate, setRotate] = useState(true)

  useEffect(() => { setStage(info.stages[0].key); setHighlight(null) }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const stageInfo = info.stages.find(s => s.key === stage) || info.stages[0]
  const toggle = (k) => setHighlight(h => (h === k ? null : k))
  const feature = stageInfo.features.find(f => f.key === highlight)

  return (
    <div className="explorer">
      <div className="card">
        <h2>Parasites</h2>
        <ul className="feature-list">
          {PARASITES.map(p => (
            <li key={p.key} className={p.key === key ? 'on' : ''} onClick={() => nav(`/explorer/${p.key}`)}>
              <b style={{ color: p.accent }}>{p.display_name}</b><br /><span className="small muted">{p.disease}</span>
            </li>
          ))}
        </ul>
        <h3 style={{ marginTop: '1rem' }}>Life stage</h3>
        <div className="chips">
          {info.stages.map(s => <button key={s.key} className={`chip ${s.key === stage ? 'on' : ''}`} onClick={() => { setStage(s.key); setHighlight(null) }}>{s.label}</button>)}
        </div>
        <h3 style={{ marginTop: '1rem' }}>View</h3>
        <label className="field">Wall transparency ({Math.round((1 - opacity) * 100)}%)
          <input type="range" min="0.08" max="1" step="0.01" value={opacity} onChange={e => setOpacity(+e.target.value)} /></label>
        <label className="small row"><input type="checkbox" checked={internal} onChange={e => setInternal(e.target.checked)} /> Show internal structures</label>
        <label className="small row"><input type="checkbox" checked={rotate} onChange={e => setRotate(e.target.checked)} /> Auto-rotate</label>
      </div>

      <div>
        <ModelViewer parasiteKey={key} stage={stage} highlight={highlight} onHighlight={toggle} showInternal={internal}
          wallOpacity={opacity} autoRotate={rotate} />
        {feature && <div className="alert info" style={{ marginTop: '.6rem' }}>Highlighted: <b>{feature.label}</b></div>}
      </div>

      <div className="card">
        <h2 style={{ color: info.accent }}>{stageInfo.label}</h2>
        <p className="small"><b>Size:</b> {stageInfo.size_um} µm</p>
        <p className="small">{stageInfo.summary}</p>
        <h3>Diagnostic features</h3>
        <ul className="feature-list">
          {stageInfo.features.map(f => <li key={f.key} className={highlight === f.key ? 'on' : ''} onClick={() => toggle(f.key)}>● {f.label}</li>)}
        </ul>
        <h3 style={{ marginTop: '.8rem' }}>Staining</h3>
        <p className="small">{stageInfo.staining}</p>
        <h3>Look-alikes</h3>
        <ul className="small">{info.look_alikes.map(l => <li key={l}>{l}</li>)}</ul>
        <p className="small muted">{info.notes}</p>
        <p className="small muted">Morphology source: CDC DPDx ({info.disease}). Models are procedural illustrations, not volumetric reconstructions.</p>
      </div>
    </div>
  )
}
