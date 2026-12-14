// Procedural microscope-field generator for the virtual lab.
// Draws a large "slide" world (debris, yeasts, bubbles, fibres and parasites) once, then the microscope view
// samples a window of it according to stage position, objective magnification, focus and illumination.
// Morphology/size follow CDC DPDx: Giardia cyst ~12 um oval, E. histolytica cyst ~13.5 um round, 4 nuclei,
// Cryptosporidium oocyst ~5 um round (bright pink with modified acid-fast).

export const WORLD = 2400 // px
export const UM = 4 // world px per micrometre
export const OBJECTIVES = { 10: 1500, 40: 560, 100: 240 } // world px visible across the view

export const STAINS = {
  saline: { label: 'Saline wet mount', bg: [226, 229, 205], note: 'Unstained: shows motility and refractile cysts; low contrast for nuclei.' },
  iodine: { label: "Lugol's iodine wet mount", bg: [224, 200, 128], note: 'Stains glycogen and nuclei - recommended for Giardia and Entamoeba cysts.' },
  acidfast: { label: 'Modified acid-fast (Kinyoun)', bg: [118, 168, 170], note: 'Oocysts stain bright red/pink on blue-green - recommended for Cryptosporidium.' },
}
export const RECOMMENDED_STAIN = { giardia: 'iodine', entamoeba_histolytica: 'iodine', cryptosporidium: 'acidfast' }

function rng(seed) {
  let s = seed % 2147483647 || 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))

function drawGiardia(ctx, stain, r) {
  const cyst = stain === 'iodine' ? [176, 128, 40] : stain === 'acidfast' ? [150, 190, 190] : [190, 200, 160]
  const rx = 7 * UM, ry = 11.5 * UM * (0.9 + r() * 0.2)
  ctx.lineWidth = 3; ctx.strokeStyle = rgb(mix(cyst, [60, 40, 10], 0.5), 0.9); ctx.fillStyle = rgb(mix(cyst, [255, 255, 255], 0.35), 0.95)
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = rgb(cyst, 0.85) // retracted cytoplasm leaves a clear halo
  ctx.beginPath(); ctx.ellipse(0, 0, rx - 5, ry - 6, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = rgb(mix(cyst, [40, 20, 0], 0.65))
  ;[[-6, -ry + 18], [6, -ry + 18], [-6, -ry + 32], [6, -ry + 32]].forEach(([x, y]) => { ctx.beginPath(); ctx.ellipse(x, y, 4, 5, 0, 0, Math.PI * 2); ctx.fill() })
  ctx.strokeStyle = rgb(mix(cyst, [40, 20, 0], 0.6), 0.8); ctx.lineWidth = 1.4
  ;[-3, 3].forEach(x => { ctx.beginPath(); ctx.moveTo(x, -ry + 12); ctx.quadraticCurveTo(x * 2, 0, x * 1.5, ry - 8); ctx.stroke() })
  ctx.lineWidth = 2.5; ;[-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * 4, 6); ctx.lineTo(s * 10, 14); ctx.stroke() })
}

function drawEntamoeba(ctx, stain, r) {
  const cyst = stain === 'iodine' ? [190, 150, 60] : stain === 'acidfast' ? [150, 190, 190] : [200, 205, 170]
  const R = 6.75 * UM * (0.9 + r() * 0.2)
  ctx.lineWidth = 2.5; ctx.strokeStyle = rgb(mix(cyst, [60, 40, 10], 0.5)); ctx.fillStyle = rgb(mix(cyst, [90, 60, 10], 0.15), 0.95)
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ;[[-9, -9], [10, -8], [-8, 10], [9, 9]].forEach(([x, y]) => {
    ctx.strokeStyle = rgb(mix(cyst, [30, 15, 0], 0.7)); ctx.lineWidth = 1.6
    ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.stroke() // fine peripheral chromatin
    ctx.fillStyle = rgb(mix(cyst, [30, 15, 0], 0.8)); ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fill() // central karyosome
  })
  ctx.fillStyle = rgb(mix(cyst, [30, 15, 0], 0.55), 0.8) // chromatoid body with blunt ends
  ctx.beginPath(); ctx.roundRect(-11, -2.5, 22, 5, 2.5); ctx.fill()
}

function drawCrypto(ctx, stain, r) {
  const R = 2.5 * UM * (0.9 + r() * 0.2)
  if (stain === 'acidfast') {
    ctx.fillStyle = 'rgb(214,58,108)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = 'rgba(120,10,50,.9)'; ctx.lineWidth = 1.4
    ctx.beginPath(); ctx.arc(-1, 0, R * 0.55, 0.3, 2.6); ctx.stroke(); ctx.beginPath(); ctx.arc(1, 1, R * 0.5, 3.5, 5.8); ctx.stroke()
  } else {
    ctx.strokeStyle = stain === 'iodine' ? 'rgba(120,90,30,.6)' : 'rgba(120,130,110,.55)'; ctx.lineWidth = 1.5
    ctx.fillStyle = 'rgba(255,255,240,.35)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  }
}

const DRAW = { giardia: drawGiardia, entamoeba_histolytica: drawEntamoeba, cryptosporidium: drawCrypto }

/** Build the slide world. Returns { canvas, targets:[{x,y,r}] , start:{x,y} }. */
export function buildField(parasiteKey, stain, seed = Date.now()) {
  const r = rng(seed)
  const c = document.createElement('canvas')
  c.width = c.height = WORLD
  const ctx = c.getContext('2d')
  const bg = STAINS[stain].bg
  ctx.fillStyle = rgb(bg); ctx.fillRect(0, 0, WORLD, WORLD)
  // uneven background texture
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rgb(mix(bg, r() > 0.5 ? [255, 255, 255] : [90, 80, 40], 0.08 + r() * 0.1), 0.35)
    ctx.beginPath(); ctx.arc(r() * WORLD, r() * WORLD, 6 + r() * 40, 0, Math.PI * 2); ctx.fill()
  }
  // faecal debris: irregular polygons
  for (let i = 0; i < 260; i++) {
    const x = r() * WORLD, y = r() * WORLD, s = 4 + r() * 26
    ctx.fillStyle = rgb(mix(bg, [70, 55, 20], 0.2 + r() * 0.3), 0.6)
    ctx.beginPath()
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, rr = s * (0.5 + r() * 0.7); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) }
    ctx.closePath(); ctx.fill()
  }
  // plant fibres
  ctx.lineCap = 'round'
  for (let i = 0; i < 25; i++) {
    const x = r() * WORLD, y = r() * WORLD, a = r() * Math.PI, l = 60 + r() * 160
    ctx.strokeStyle = rgb(mix(bg, [100, 90, 30], 0.5), 0.7); ctx.lineWidth = 4 + r() * 6
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke()
  }
  // yeasts (look-alikes, some budding)
  for (let i = 0; i < 60; i++) {
    const x = r() * WORLD, y = r() * WORLD
    ctx.fillStyle = rgb(mix(bg, stain === 'acidfast' ? [60, 90, 160] : [150, 140, 90], 0.6), 0.9)
    ctx.beginPath(); ctx.ellipse(x, y, 2.5 * UM, 3.2 * UM, r() * 3, 0, Math.PI * 2); ctx.fill()
    if (r() > 0.6) { ctx.beginPath(); ctx.arc(x + 12, y - 10, 1.4 * UM, 0, Math.PI * 2); ctx.fill() }
  }
  // air bubbles
  for (let i = 0; i < 8; i++) {
    const x = r() * WORLD, y = r() * WORLD, R = 25 + r() * 60
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.strokeStyle = 'rgba(20,20,20,.75)'; ctx.lineWidth = 5
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  }
  // parasites, kept away from the edges and from the start position
  const targets = []
  const start = { x: 300 + r() * 300, y: 300 + r() * 300 }
  const n = 3 + Math.floor(r() * 3)
  while (targets.length < n) {
    const x = 400 + r() * (WORLD - 800), y = 400 + r() * (WORLD - 800)
    if (Math.hypot(x - start.x, y - start.y) < 500 || targets.some(t => Math.hypot(t.x - x, t.y - y) < 200)) continue
    ctx.save(); ctx.translate(x, y); ctx.rotate(r() * Math.PI * 2)
    DRAW[parasiteKey](ctx, stain, r)
    ctx.restore()
    targets.push({ x, y, r: parasiteKey === 'cryptosporidium' ? 14 : 45 })
  }
  return { canvas: c, targets, start }
}

/** Render the microscope view into `view` canvas. */
export function renderView(view, world, { x, y, objective, focusError, light }) {
  const ctx = view.getContext('2d')
  const span = OBJECTIVES[objective]
  const blur = Math.min(12, Math.abs(focusError) * (objective / 10) * 0.9)
  ctx.save()
  ctx.filter = `blur(${blur.toFixed(2)}px) brightness(${light.toFixed(2)})`
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, view.width, view.height)
  ctx.drawImage(world, x - span / 2, y - span / 2, span, span, 0, 0, view.width, view.height)
  ctx.restore()
}
