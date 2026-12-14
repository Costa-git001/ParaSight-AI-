// Pure helpers for mapping between displayed (CSS) pixels and natural image pixels.

/** Convert a rectangle drawn on a displayed image to natural-pixel ROI, clamped to the image. */
export function displayRectToRoi(rect, displayW, displayH, naturalW, naturalH) {
  const sx = naturalW / displayW
  const sy = naturalH / displayH
  let x = Math.min(rect.x0, rect.x1), y = Math.min(rect.y0, rect.y1)
  let w = Math.abs(rect.x1 - rect.x0), h = Math.abs(rect.y1 - rect.y0)
  x = Math.max(0, Math.round(x * sx)); y = Math.max(0, Math.round(y * sy))
  w = Math.min(naturalW - x, Math.round(w * sx)); h = Math.min(naturalH - y, Math.round(h * sy))
  return { x, y, width: w, height: h }
}

/** Normalised bbox [x1,y1,x2,y2] (0-1) -> CSS percentage box for an overlay. */
export function bboxToPercentStyle([x1, y1, x2, y2]) {
  return {
    left: `${(x1 * 100).toFixed(3)}%`, top: `${(y1 * 100).toFixed(3)}%`,
    width: `${((x2 - x1) * 100).toFixed(3)}%`, height: `${((y2 - y1) * 100).toFixed(3)}%`,
  }
}

export const pct = (v) => (v == null ? '-' : `${(v * 100).toFixed(1)}%`)
