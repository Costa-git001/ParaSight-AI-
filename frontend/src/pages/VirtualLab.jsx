import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ImageWithBoxes from '../components/ImageWithBoxes.jsx'
import ModelViewer from '../components/ModelViewer.jsx'
import { api, url } from '../lib/api.js'
import { buildField, OBJECTIVES, RECOMMENDED_STAIN, renderView, STAINS, WORLD } from '../lib/fieldRenderer.js'
import { pct } from '../lib/geometry.js'
import { byKey, labelOf, PARASITES } from '../lib/parasites.js'

const STEPS = ['1. Slide preparation', '2. Microscopy', '3. AI analysis', '4. Identify & explore']

const PROCEDURES = {
  saline: ['Label the slide (sample code only - no patient name)', 'Place a drop of 0.85% saline on the slide',
    'Emulsify about 2 mg of stool in the drop with an applicator stick', 'Lower a coverslip at 45° to avoid air bubbles'],
  iodine: ['Label the slide (sample code only - no patient name)', "Place a drop of Lugol's iodine (1:5 dilution) on the slide",
    'Emulsify about 2 mg of stool in the drop with an applicator stick', 'Lower a coverslip at 45° to avoid air bubbles'],
  acidfast: ['Label the slide and prepare a thin smear of concentrated stool', 'Air-dry, then fix with absolute methanol for 1 minute',
    'Stain with Kinyoun carbol fuchsin, then decolourise with 1% sulfuric acid', 'Counterstain with methylene blue / malachite green, rinse and dry'],
}

export default function VirtualLab() {
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState('quiz')
  const [chosen, setChosen] = useState('giardia')
  const [secret, setSecret] = useState(() => PARASITES[Math.floor(Math.random() * PARASITES.length)].key)
  const [stain, setStain] = useState('iodine')
  const [done, setDone] = useState(0)
  const [capture, setCapture] = useState(null) // { blob, dataUrl }
  const [prediction, setPrediction] = useState(null)
  const [guess, setGuess] = useState(null)
  const [log, setLog] = useState([])
  const truth = mode === 'quiz' ? secret : chosen
  const procedure = PROCEDURES[stain]
  const note = (m) => setLog(l => [...l, m])

  const reset = () => {
    setStep(0); setDone(0); setCapture(null); setPrediction(null); setGuess(null); setLog([])
    setSecret(PARASITES[Math.floor(Math.random() * PARASITES.length)].key)
  }

  return (
    <>
      <div className="row" style={{ marginBottom: '.8rem' }}>
        <h1 style={{ margin: 0 }}>Virtual parasitology lab</h1><span className="spacer" />
        <button className="btn sm" onClick={reset}>↺ Restart</button>
      </div>
      <div className="stepper">
        {STEPS.map((s, i) => <div key={s} className={`s ${i === step ? 'on' : i < step ? 'done' : ''}`}>{i < step ? '✓ ' : ''}{s}</div>)}
      </div>

      {step === 0 && (
        <div className="grid two">
          <div className="card">
            <h2>Choose specimen and stain</h2>
            <div className="chips" style={{ marginBottom: '.8rem' }}>
              <button className={`chip ${mode === 'quiz' ? 'on' : ''}`} onClick={() => setMode('quiz')}>Unknown sample (quiz)</button>
              <button className={`chip ${mode === 'guided' ? 'on' : ''}`} onClick={() => setMode('guided')}>Guided: I choose the parasite</button>
            </div>
            {mode === 'guided' && (
              <label className="field">Parasite in the sample
                <select value={chosen} onChange={e => setChosen(e.target.value)}>
                  {PARASITES.map(p => <option key={p.key} value={p.key}>{p.display_name}</option>)}
                </select></label>
            )}
            <label className="field">Preparation / stain
              <select value={stain} onChange={e => { setStain(e.target.value); setDone(0) }}>
                {Object.entries(STAINS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
              </select></label>
            <p className="small muted">{STAINS[stain].note}</p>
            {mode === 'guided' && RECOMMENDED_STAIN[chosen] !== stain && (
              <div className="alert warn small">Tip: {STAINS[RECOMMENDED_STAIN[chosen]].label} is the recommended preparation for {labelOf(chosen)}.</div>
            )}
            <h3>Procedure</h3>
            <ol className="small">
              {procedure.map((p, i) => (
                <li key={p} style={{ opacity: i <= done ? 1 : 0.45 }}>
                  {p} {i < done ? '✓' : i === done ? <button className="btn sm" onClick={() => { setDone(d => d + 1); note(`Prep: ${p}`) }}>Do it</button> : null}
                </li>
              ))}
            </ol>
            <button className="btn primary" disabled={done < procedure.length} onClick={() => setStep(1)}>Place slide on the microscope →</button>
          </div>
          <div className="card"><h2>Slide</h2><SlideSvg done={done} stain={stain} /></div>
        </div>
      )}

      {step === 1 && (
        <Microscope parasiteKey={truth} stain={stain} onLog={note}
          onCapture={(c) => { setCapture(c); setStep(2) }} />
      )}

      {step === 2 && capture && (
        <AnalysisStep capture={capture} prediction={prediction} setPrediction={setPrediction} onNext={() => setStep(3)} onLog={note} />
      )}

      {step === 3 && (
        <IdentifyStep truth={truth} guess={guess} setGuess={setGuess} prediction={prediction} stain={stain} log={log} onRestart={reset} />
      )}
    </>
  )
}

function SlideSvg({ done, stain }) {
  const tint = `rgb(${STAINS[stain].bg.join(',')})`
  return (
    <svg className="slide-svg" viewBox="0 0 460 180" role="img" aria-label="Glass slide">
      <rect x="10" y="40" width="440" height="100" rx="6" fill="#dff3f6" stroke="#8fb9c2" opacity=".9" />
      <rect x="18" y="48" width="80" height="84" fill="#f4f4f4" />
      {done >= 1 && <text x="58" y="95" textAnchor="middle" fontSize="13" fill="#333">PS-001</text>}
      {done >= 2 && <ellipse cx="270" cy="90" rx="46" ry="30" fill={tint} opacity=".85" />}
      {done >= 3 && <ellipse cx="270" cy="90" rx="40" ry="24" fill="#8a6a2a" opacity=".45" />}
      {done >= 4 && <rect x="220" y="52" width="100" height="76" fill="#bfe9f2" opacity=".35" stroke="#7fb7c4" />}
      <text x="230" y="168" textAnchor="middle" fontSize="12" fill="#93aeb6">{done}/4 preparation steps</text>
    </svg>
  )
}

function Microscope({ parasiteKey, stain, onCapture, onLog }) {
  const view = useRef(null)
  const field = useMemo(() => buildField(parasiteKey, stain, Math.floor(Math.random() * 1e9)), [parasiteKey, stain])
  const [pos, setPos] = useState(field.start)
  const [objective, setObjective] = useState(10)
  const [focus, setFocus] = useState(() => (Math.random() > 0.5 ? 1 : -1) * (4 + Math.random() * 4))
  const [light, setLight] = useState(0.85)
  const drag = useRef(null)
  const span = OBJECTIVES[objective]
  const focusError = focus // 0 = in focus

  useEffect(() => {
    renderView(view.current, field.canvas, { x: pos.x, y: pos.y, objective, focusError, light })
  }, [pos, objective, focusError, light, field])

  const nearest = field.targets.reduce((best, t) => {
    const d = Math.hypot(t.x - pos.x, t.y - pos.y)
    return d < best.d ? { d, t } : best
  }, { d: Infinity, t: null })
  const inView = nearest.d < span * 0.35
  const centred = nearest.d < Math.max(nearest.t?.r || 40, span * 0.12)
  const focused = Math.abs(focusError) < 0.6
  const ready = centred && focused && objective >= 40 && light > 0.6 && light < 1.4

  const clamp = (v) => Math.min(WORLD - span / 2, Math.max(span / 2, v))
  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, pos } }
  const move = (e) => {
    if (!drag.current) return
    const k = span / view.current.clientWidth
    setPos({ x: clamp(drag.current.pos.x - (e.clientX - drag.current.x) * k), y: clamp(drag.current.pos.y - (e.clientY - drag.current.y) * k) })
  }
  const up = () => { drag.current = null }

  const snap = () => {
    // Re-render without blur so the capture is what an in-focus camera would record.
    renderView(view.current, field.canvas, { x: pos.x, y: pos.y, objective, focusError: 0, light })
    view.current.toBlob(blob => {
      onLog(`Captured field at ${objective}x (focus error ${focusError.toFixed(1)})`)
      onCapture({ blob, dataUrl: view.current.toDataURL('image/png') })
    }, 'image/png')
  }

  return (
    <div className="grid two">
      <div className="card" style={{ display: 'flex', justifyContent: 'center' }}>
        <div className="scope" onPointerDown={down} onPointerMove={move} onPointerUp={up}
          data-nearest={nearest.t ? `${Math.round(nearest.t.x - pos.x)},${Math.round(nearest.t.y - pos.y)}` : ''}>
          <canvas ref={view} width={640} height={640} />
          <div className="reticle" />
        </div>
      </div>
      <div className="card">
        <h2>Microscope controls</h2>
        <p className="small muted">Scan the slide by dragging the view (mechanical stage). Start at 10x, find a candidate object,
          centre it, switch to 40x or 100x and refocus.</p>
        <div className="chips" style={{ marginBottom: '.8rem' }}>
          {[10, 40, 100].map(o => <button key={o} className={`chip ${o === objective ? 'on' : ''}`}
            onClick={() => { setObjective(o); setPos(p => ({ x: Math.min(WORLD - OBJECTIVES[o] / 2, Math.max(OBJECTIVES[o] / 2, p.x)), y: Math.min(WORLD - OBJECTIVES[o] / 2, Math.max(OBJECTIVES[o] / 2, p.y)) })); setFocus(f => f + (o === 100 ? 1.2 : o === 40 ? 0.7 : 0)); onLog(`Objective ${o}x`) }}>
            {o}x{o === 100 ? ' (oil)' : ''}</button>)}
        </div>
        <label className="field">Coarse focus<input type="range" min="-10" max="10" step="0.1" value={focus} onChange={e => setFocus(+e.target.value)} /></label>
        <div className="row small" style={{ marginBottom: '.6rem' }}>Fine focus
          <button className="btn sm" onClick={() => setFocus(f => +(f - 0.15).toFixed(2))}>−</button>
          <button className="btn sm" onClick={() => setFocus(f => +(f + 0.15).toFixed(2))}>+</button>
        </div>
        <label className="field">Illumination ({Math.round(light * 100)}%)<input type="range" min="0.3" max="1.8" step="0.01" value={light} onChange={e => setLight(+e.target.value)} /></label>
        <div className="row small" style={{ gap: '1rem' }}>
          <span>{inView ? '🟢 candidate in view' : '⚪ keep scanning'}</span>
          <span>{centred ? '🟢 centred' : '⚪ not centred'}</span>
          <span>{focused ? '🟢 in focus' : '⚪ out of focus'}</span>
          <span>{objective >= 40 ? '🟢 ≥40x' : '⚪ use 40x/100x'}</span>
        </div>
        <button className="btn primary" style={{ marginTop: '1rem' }} disabled={!ready} onClick={snap}>📸 Capture field for AI analysis</button>
        {!ready && <p className="small muted">The capture button unlocks when an object is centred and in focus at 40x or higher with suitable lighting.</p>}
      </div>
    </div>
  )
}

function AnalysisStep({ capture, prediction, setPrediction, onNext, onLog }) {
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true); setErr(null)
    try {
      const res = await api.analyse({ file: capture.blob, filename: 'virtual_lab_capture.png', source: 'virtual_lab', uploaderName: 'Virtual lab' })
      setPrediction(res)
      onLog(`AI: ${labelOf(res.predicted_class)} ${pct(res.confidence_score)} (${res.model_version})`)
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }
  useEffect(() => { if (!prediction) run() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid two">
      <div className="card">
        <h2>Captured field</h2>
        {prediction
          ? <ImageWithBoxes src={url(prediction.image_url)} detections={prediction.detections} imageWidth={prediction.image_width} imageHeight={prediction.image_height} />
          : <img src={capture.dataUrl} alt="capture" style={{ maxWidth: '100%', borderRadius: 10 }} />}
      </div>
      <div className="card">
        <h2>AI analysis</h2>
        {busy && <p>Sending image to the ParaSight AI model...</p>}
        {err && <><div className="alert error">{err}</div><button className="btn" onClick={run}>Retry</button></>}
        {prediction && (
          <>
            <div className={`alert ${prediction.low_confidence ? 'warn' : 'info'}`}>{prediction.message}</div>
            {prediction.is_demo_model && <div className="alert error small">Demo detector active - boxes come from rule-based image processing, not the trained model.</div>}
            <p className="small">Model: <code>{prediction.model_version}</code> - {Math.round(prediction.processing_time_ms)} ms</p>
            <p className="small muted">The AI suggestion is hidden from the quiz answer until you make your own identification.
              The record is saved in <Link to={`/results/${prediction.prediction_id}`}>history</Link> for review.</p>
            <p className="small muted">Note: virtual-lab fields are drawn illustrations; a model trained on real micrographs may not recognise them reliably.</p>
            <button className="btn primary" onClick={onNext}>Identify the parasite →</button>
          </>
        )}
      </div>
    </div>
  )
}

function IdentifyStep({ truth, guess, setGuess, prediction, stain, log, onRestart }) {
  const correct = guess === truth
  const aiCorrect = prediction?.predicted_class === truth
  const stainOk = RECOMMENDED_STAIN[truth] === stain
  return (
    <>
      <div className="card">
        <h2>What parasite is on this slide?</h2>
        <div className="chips">
          {PARASITES.map(p => (
            <button key={p.key} className={`chip ${guess === p.key ? 'on' : ''}`} disabled={!!guess} onClick={() => setGuess(p.key)}>{p.display_name}</button>
          ))}
        </div>
        {guess && (
          <div style={{ marginTop: '1rem' }}>
            <div className={`alert ${correct ? 'ok' : 'error'}`}>{correct ? '✓ Correct!' : `✗ Not quite - this slide contained ${labelOf(truth)}.`}</div>
            <div className="grid tiles">
              <div className="tile"><div className="k">Your answer</div><div className="v" style={{ fontSize: '1rem' }}>{labelOf(guess)}</div></div>
              <div className="tile"><div className="k">AI suggestion</div><div className="v" style={{ fontSize: '1rem' }}>{prediction ? `${labelOf(prediction.predicted_class)} ${pct(prediction.confidence_score)}` : '-'}</div></div>
              <div className="tile"><div className="k">Ground truth</div><div className="v" style={{ fontSize: '1rem' }}>{labelOf(truth)}</div></div>
              <div className="tile"><div className="k">Score</div><div className="v">{(correct ? 2 : 0) + (stainOk ? 1 : 0) + 1}/4</div></div>
            </div>
            <ul className="small">
              <li>Preparation: {STAINS[stain].label} {stainOk ? '(recommended ✓)' : `(recommended: ${STAINS[RECOMMENDED_STAIN[truth]].label})`}</li>
              <li>Microscopy: object found, centred and focused ✓</li>
              <li>AI {aiCorrect ? 'agreed with the ground truth' : 'did not match the ground truth - a reminder that every AI result needs human review'}.</li>
            </ul>
          </div>
        )}
      </div>
      {guess && (
        <div className="card">
          <div className="row"><h2 style={{ margin: 0 }}>Explore {labelOf(truth)} in 3D</h2><span className="spacer" />
            <Link className="btn" to={`/explorer/${truth}`}>Full explorer →</Link>
            <button className="btn primary" onClick={onRestart}>New sample</button></div>
          <p className="small muted">Key features: {byKey[truth].stages[0].features.map(f => f.label).join('; ')}</p>
          <ModelViewer parasiteKey={truth} compact />
          <details style={{ marginTop: '.8rem' }}><summary className="small muted">Lab log</summary><ol className="small">{log.map((l, i) => <li key={i}>{l}</li>)}</ol></details>
        </div>
      )}
    </>
  )
}
