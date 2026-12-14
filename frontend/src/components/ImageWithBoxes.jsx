import { bboxToPercentStyle, pct } from '../lib/geometry.js'
import { colourOf, labelOf } from '../lib/parasites.js'

/** Original image with detection boxes overlaid in percentage coordinates (resolution-independent). */
export default function ImageWithBoxes({ src, detections = [], roi, imageWidth, imageHeight, showBoxes = true, selected, onSelect }) {
  return (
    <div className="imgwrap">
      <img src={src} alt="Submitted microscope image" />
      {roi && (
        <div className="roi" style={bboxToPercentStyle([roi.x / imageWidth, roi.y / imageHeight,
          (roi.x + roi.width) / imageWidth, (roi.y + roi.height) / imageHeight])} title="Selected region of interest" />
      )}
      {showBoxes && detections.map((d, i) => {
        const c = colourOf(d.class_name)
        return (
          <div key={i} className={`bbox ${d.above_threshold ? '' : 'low'}`} onClick={() => onSelect?.(i)}
            style={{ ...bboxToPercentStyle(d.bbox_norm), borderColor: c, boxShadow: selected === i ? `0 0 0 3px ${c}66` : 'none' }}
            title={`${labelOf(d.class_name)} ${pct(d.confidence)}`}>
            <span className="lbl" style={{ background: c }}>{labelOf(d.class_name).split(' ')[0]} {pct(d.confidence)}</span>
          </div>
        )
      })}
    </div>
  )
}
