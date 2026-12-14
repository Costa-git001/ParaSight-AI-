import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import RoiSelector from '../components/RoiSelector.jsx'
import { api } from '../lib/api.js'

const MAX_MB = 10
const TYPES = ['image/jpeg', 'image/png', 'image/bmp', 'image/tiff', 'image/webp']

export default function Analyze() {
  const nav = useNavigate()
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [roi, setRoi] = useState(null)
  const [name, setName] = useState(localStorage.getItem('ps_uploader') || '')
  const [source, setSource] = useState('upload')
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const [webcam, setWebcam] = useState(false)
  const inputRef = useRef(null)
  const camRef = useRef(null)

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const choose = (f, src = 'upload') => {
    setErr(null)
    if (!f) return
    // Client-side checks give instant feedback; the server re-validates everything (FR-05).
    if (f.type && !TYPES.includes(f.type)) { setErr(`Unsupported file type (${f.type}). Use JPEG, PNG, BMP, TIFF or WebP.`); return }
    if (f.size > MAX_MB * 1024 * 1024) { setErr(`Image is larger than ${MAX_MB} MB. Please resize it.`); return }
    setFile(f); setRoi(null); setSource(src)
    setPreview(URL.createObjectURL(f))
  }

  const submit = async () => {
    setBusy(true); setErr(null)
    try {
      if (name) localStorage.setItem('ps_uploader', name)
      const res = await api.analyse({ file, roi, uploaderName: name || undefined, source })
      nav(`/results/${res.prediction_id}`)
    } catch (e) {
      setErr(e.message) // the selected image is kept so the user can retry (NFR-03)
    } finally { setBusy(false) }
  }

  return (
    <div className="grid two">
      <div className="card">
        <h2>1. Capture or upload</h2>
        <div className={`dropzone ${drag ? 'drag' : ''}`} onClick={() => inputRef.current.click()}
          onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); choose(e.dataTransfer.files[0]) }}>
          <p><b>Drop a microscope image here</b> or click to browse</p>
          <p className="small muted">JPEG, PNG, BMP, TIFF or WebP, up to {MAX_MB} MB</p>
        </div>
        <input ref={inputRef} type="file" accept="image/*" hidden onChange={e => choose(e.target.files[0])} />
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={e => choose(e.target.files[0], 'camera')} />
        <div className="row" style={{ marginTop: '.8rem' }}>
          <button className="btn" onClick={() => camRef.current.click()}>📷 Phone camera</button>
          <button className="btn" onClick={() => setWebcam(true)}>🎥 Webcam / microscope camera</button>
        </div>
        {webcam && <Webcam onClose={() => setWebcam(false)} onCapture={(f) => { setWebcam(false); choose(f, 'camera') }} />}
        <div className="alert info small" style={{ marginTop: '1rem' }}>
          Capture tips: focus sharply at 40x, centre the object, avoid glare, use even illumination. Do not include patient
          names or IDs in the image or file name.
        </div>
      </div>

      <div className="card">
        <h2>2. Preview, select region and analyse</h2>
        {!preview && <p className="muted">No image selected yet.</p>}
        {preview && (
          <>
            <p className="small muted">Optional: drag on the image to analyse only a region of interest. {roi
              ? <>Region: {roi.width} x {roi.height} px at ({roi.x}, {roi.y}) <button className="btn sm" onClick={() => setRoi(null)}>Use full image</button></>
              : 'Currently analysing the full image.'}</p>
            <RoiSelector src={preview} roi={roi} onChange={setRoi} />
            <label className="field" style={{ marginTop: '.8rem' }}>Your name (optional)
              <input value={name} onChange={e => setName(e.target.value)} placeholder="Student / trainee" maxLength={120} /></label>
            {err && <div className="alert error">{err}</div>}
            <div className="row">
              <button className="btn primary" disabled={busy} onClick={submit}>{busy ? 'Analysing...' : err ? 'Retry analysis' : 'Analyse image'}</button>
              <button className="btn" disabled={busy} onClick={() => { setFile(null); setPreview(null); setRoi(null); setErr(null) }}>Clear</button>
            </div>
          </>
        )}
        {!preview && err && <div className="alert error">{err}</div>}
      </div>
    </div>
  )
}

function Webcam({ onCapture, onClose }) {
  const videoRef = useRef(null)
  const [err, setErr] = useState(null)
  useEffect(() => {
    let stream
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment' } })
      .then(s => { stream = s; videoRef.current.srcObject = s })
      .catch(() => setErr('Camera not available or permission denied.'))
    return () => stream?.getTracks().forEach(t => t.stop())
  }, [])
  const snap = () => {
    const v = videoRef.current
    const c = document.createElement('canvas')
    c.width = v.videoWidth; c.height = v.videoHeight
    c.getContext('2d').drawImage(v, 0, 0)
    c.toBlob(b => onCapture(new File([b], `capture_${Date.now()}.png`, { type: 'image/png' })), 'image/png')
  }
  return (
    <div className="card" style={{ marginTop: '1rem' }}>
      {err ? <div className="alert error">{err}</div> : <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', borderRadius: 10 }} />}
      <div className="row" style={{ marginTop: '.6rem' }}>
        {!err && <button className="btn primary" onClick={snap}>Capture</button>}
        <button className="btn" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
