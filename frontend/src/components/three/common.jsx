// Shared building blocks for the procedural parasite models.
// All models are built in code from geometric primitives (no downloaded 3D assets), with proportions
// taken from CDC DPDx morphology descriptions (see shared/parasites.json for the references).
import { createContext, useContext, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export const FeatureCtx = createContext({ highlight: null, select: () => {}, showInternal: true, wallOpacity: 0.35 })
export const useFeatures = () => useContext(FeatureCtx)

/** A clickable mesh tied to one or more diagnostic-feature keys; pulses when its feature is highlighted. */
export function Part({ feature, color, opacity = 1, internal = false, roughness = 0.55, wall = false, children, ...props }) {
  const { highlight, select, showInternal, wallOpacity } = useFeatures()
  const mat = useRef()
  const [hover, setHover] = useState(false)
  const keys = Array.isArray(feature) ? feature : feature ? [feature] : []
  const on = highlight != null && keys.includes(highlight)
  const op = wall ? wallOpacity : opacity
  useFrame(({ clock }) => {
    if (!mat.current) return
    mat.current.emissiveIntensity = on ? 0.55 + 0.35 * Math.sin(clock.elapsedTime * 5) : hover && keys.length ? 0.25 : 0
  })
  if (internal && !showInternal) return null
  return (
    <mesh {...props}
      onClick={(e) => { if (keys.length) { e.stopPropagation(); select(keys[0]) } }}
      onPointerOver={(e) => { if (keys.length) { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer' } }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = '' }}>
      {children}
      <meshStandardMaterial ref={mat} color={color} emissive="#fff3b0" emissiveIntensity={0} roughness={roughness}
        transparent={op < 1} opacity={op} depthWrite={op >= 0.95} side={op < 1 ? THREE.DoubleSide : THREE.FrontSide} />
    </mesh>
  )
}

/** Tube along a smooth curve through the given points. */
export function Tube({ points, radius = 0.02, ...partProps }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), [points])
  return <Part {...partProps}><tubeGeometry args={[curve, 48, radius, 8, false]} /></Part>
}

/** Arc points for crescent / banana shapes. */
export function arc(radius, startDeg, endDeg, n = 12, z = 0) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const a = THREE.MathUtils.degToRad(startDeg + (endDeg - startDeg) * (i / n))
    pts.push([Math.cos(a) * radius, Math.sin(a) * radius, z])
  }
  return pts
}

/** Random points inside a sphere - granular cytoplasm. Seeded so the model is identical on every load. */
export function Granules({ count = 400, radius = 1, scale = [1, 1, 1], color = '#c9d6a3', size = 0.025, feature }) {
  const { highlight, showInternal } = useFeatures()
  const geo = useMemo(() => {
    let s = 7
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      let x, y, z
      do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1 } while (x * x + y * y + z * z > 1)
      arr.set([x * radius * scale[0], y * radius * scale[1], z * radius * scale[2]], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    return g
  }, [count, radius, scale])
  if (!showInternal) return null
  const on = feature && highlight === feature
  return <points geometry={geo}><pointsMaterial color={on ? '#fff3b0' : color} size={on ? size * 1.8 : size} transparent opacity={0.85} /></points>
}

/** Nucleus with central karyosome and optional ring of peripheral chromatin. */
export function Nucleus({ position, radius = 0.2, karyosome = 0.05, chromatin = true, feature = 'nuclei', karyoFeature, chromFeature, color = '#7d6aa8' }) {
  const dots = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2
    return [Math.cos(a) * radius * 0.95, Math.sin(a) * radius * 0.95, 0]
  }), [radius])
  return (
    <group position={position}>
      <Part feature={feature} color={color} opacity={0.55} internal><sphereGeometry args={[radius, 24, 16]} /></Part>
      <Part feature={karyoFeature || feature} color="#2a1840" internal><sphereGeometry args={[karyosome, 12, 8]} /></Part>
      {chromatin && dots.map((p, i) => (
        <Part key={i} feature={chromFeature || feature} color="#3b2457" internal position={p}><sphereGeometry args={[radius * 0.09, 6, 4]} /></Part>
      ))}
    </group>
  )
}

/** Gentle idle animation so models feel alive without distracting. */
export function Float({ children, speed = 0.6, amp = 0.05 }) {
  const g = useRef()
  useFrame(({ clock }) => { if (g.current) g.current.position.y = Math.sin(clock.elapsedTime * speed) * amp })
  return <group ref={g}>{children}</group>
}
