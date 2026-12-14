import { useRef, useState } from 'react'
import { displayRectToRoi } from '../lib/geometry.js'

/** Drag on the preview to select a region of interest (FR-04). Works with mouse, pen and touch. */
export default function RoiSelector({ src, roi, onChange }) {
  const imgRef = useRef(null)
  const [drag, setDrag] = useState(null)

  const point = (e) => {
    const r = imgRef.current.getBoundingClientRect()
    return { x: Math.min(Math.max(e.clientX - r.left, 0), r.width), y: Math.min(Math.max(e.clientY - r.top, 0), r.height) }
  }
  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = point(e); setDrag({ x0: p.x, y0: p.y, x1: p.x, y1: p.y }) }
  const move = (e) => { if (drag) { const p = point(e); setDrag(d => ({ ...d, x1: p.x, y1: p.y })) } }
  const up = () => {
    if (!drag) return
    const img = imgRef.current
    const r = displayRectToRoi(drag, img.clientWidth, img.clientHeight, img.naturalWidth, img.naturalHeight)
    setDrag(null)
    onChange(r.width >= 32 && r.height >= 32 ? r : null)
  }

  let box = null
  const img = imgRef.current
  if (drag) {
    box = { left: Math.min(drag.x0, drag.x1), top: Math.min(drag.y0, drag.y1), width: Math.abs(drag.x1 - drag.x0), height: Math.abs(drag.y1 - drag.y0) }
  } else if (roi && img?.naturalWidth) {
    const sx = img.clientWidth / img.naturalWidth, sy = img.clientHeight / img.naturalHeight
    box = { left: roi.x * sx, top: roi.y * sy, width: roi.width * sx, height: roi.height * sy }
  }
  return (
    <div className="imgwrap" onPointerDown={down} onPointerMove={move} onPointerUp={up} style={{ cursor: 'crosshair' }}>
      <img ref={imgRef} src={src} alt="Preview" draggable={false} onLoad={() => onChange(roi)} />
      {box && <div className="roi" style={box} />}
    </div>
  )
}
