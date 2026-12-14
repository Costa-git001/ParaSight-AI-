import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Granules, Nucleus, Part, Tube } from './common.jsx'

// Giardia duodenalis. Cyst: oval, 8-19 um, 4 nuclei, axonemes, median bodies.
// Trophozoite: pear-shaped, 10-20 um, 2 nuclei, ventral sucking disk, 8 flagella, median bodies. (CDC DPDx)

const CYST_AXONEMES = [
  [[-0.1, 0.72, 0.05], [-0.07, 0.15, 0.08], [-0.1, -0.45, 0.05], [-0.18, -0.72, 0]],
  [[0.1, 0.72, 0.05], [0.07, 0.15, 0.08], [0.1, -0.45, 0.05], [0.18, -0.72, 0]],
  [[-0.04, 0.7, -0.1], [-0.02, 0.1, -0.12], [-0.04, -0.5, -0.1], [-0.08, -0.7, -0.05]],
  [[0.04, 0.7, -0.1], [0.02, 0.1, -0.12], [0.04, -0.5, -0.1], [0.08, -0.7, -0.05]],
]

function Cyst() {
  return (
    <group>
      <Part feature="wall" wall color="#c9e4b8" roughness={0.2}><sphereGeometry args={[1, 48, 32]} /></Part>
      <group scale={[1, 1, 1]}>
        {/* cytoplasm retracted from the wall: the characteristic clear halo */}
        <Part color="#a9c98d" opacity={0.35} internal scale={[0.82, 0.86, 0.78]}><sphereGeometry args={[1, 32, 24]} /></Part>
      </group>
      <Granules count={260} radius={0.75} scale={[0.95, 1.2, 0.85]} color="#e5f0c8" />
      {[[-0.28, 0.55, 0.2], [0.28, 0.55, 0.2], [-0.25, 0.12, -0.15], [0.25, 0.12, -0.15]].map((p, i) => (
        <Nucleus key={i} position={p} radius={0.16} karyosome={0.06} chromatin={false} feature="nuclei" />
      ))}
      {CYST_AXONEMES.map((pts, i) => <Tube key={i} points={pts} radius={0.018} feature="axonemes" color="#4c3d6b" internal />)}
      {[[-0.22, -0.35, 0.12, 0.5], [0.22, -0.35, 0.12, -0.5]].map(([x, y, z, rz], i) => (
        <Part key={i} feature="median" color="#5a2f3f" internal position={[x, y, z]} rotation={[0, 0, rz]}><capsuleGeometry args={[0.05, 0.22, 6, 12]} /></Part>
      ))}
    </group>
  )
}

function pearProfile() {
  const pts = []
  const N = 40
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const y = 1.05 - t * 2.55
    const r = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.75) * (1 - 0.62 * t) * 1.05
    pts.push(new THREE.Vector2(Math.max(r, 0.001), y))
  }
  return pts
}

const FLAGELLA = [
  { base: [-0.55, 0.45, 0], pts: [[0, 0, 0], [-0.5, -0.4, 0], [-0.8, -1.0, 0.1], [-1.1, -1.6, 0]] },
  { base: [0.55, 0.45, 0], pts: [[0, 0, 0], [0.5, -0.4, 0], [0.8, -1.0, 0.1], [1.1, -1.6, 0]] },
  { base: [-0.3, -0.5, 0], pts: [[0, 0, 0], [-0.4, -0.5, 0], [-0.55, -1.1, 0], [-0.75, -1.7, 0]] },
  { base: [0.3, -0.5, 0], pts: [[0, 0, 0], [0.4, -0.5, 0], [0.55, -1.1, 0], [0.75, -1.7, 0]] },
  { base: [-0.1, -0.2, -0.3], pts: [[0, 0, 0], [-0.1, -0.6, -0.2], [-0.2, -1.2, -0.25], [-0.3, -1.8, -0.2]] },
  { base: [0.1, -0.2, -0.3], pts: [[0, 0, 0], [0.1, -0.6, -0.2], [0.2, -1.2, -0.25], [0.3, -1.8, -0.2]] },
  { base: [-0.05, -1.45, 0], pts: [[0, 0, 0], [-0.08, -0.5, 0], [-0.02, -1.0, 0], [-0.12, -1.5, 0]] },
  { base: [0.05, -1.45, 0], pts: [[0, 0, 0], [0.08, -0.5, 0], [0.02, -1.0, 0], [0.12, -1.5, 0]] },
]

function Flagellum({ base, pts, phase }) {
  const g = useRef()
  useFrame(({ clock }) => { if (g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 6 + phase) * 0.18 })
  return <group ref={g} position={base}><Tube points={pts} radius={0.016} feature="flagella" color="#d8e6ef" /></group>
}

function Trophozoite() {
  const profile = useMemo(pearProfile, [])
  return (
    <group position={[0, 0.25, 0]}>
      <Part feature="wall" wall color="#b9dcc8" roughness={0.3} scale={[1, 1, 0.42]}><latheGeometry args={[profile, 48]} /></Part>
      <Granules count={200} radius={0.6} scale={[1.1, 1.3, 0.35]} color="#e2f2e8" />
      {/* two large nuclei give the 'face' look */}
      <Nucleus position={[-0.3, 0.45, 0.18]} radius={0.2} karyosome={0.08} chromatin={false} />
      <Nucleus position={[0.3, 0.45, 0.18]} radius={0.2} karyosome={0.08} chromatin={false} />
      {/* ventral sucking disk on the underside of the anterior half */}
      <Part feature="disk" color="#6fa3b8" opacity={0.75} position={[0, 0.35, -0.36]} rotation={[0, 0, 0]} scale={[1, 1.1, 0.25]}>
        <torusGeometry args={[0.55, 0.08, 12, 48]} />
      </Part>
      <Part feature="disk" color="#8fc0d2" opacity={0.35} position={[0, 0.35, -0.38]} scale={[1, 1.1, 0.12]}><circleGeometry args={[0.55, 48]} /></Part>
      <Part feature="median" color="#5a2f3f" internal position={[-0.12, -0.15, 0.12]} rotation={[0, 0, 1.2]}><capsuleGeometry args={[0.05, 0.22, 6, 12]} /></Part>
      <Part feature="median" color="#5a2f3f" internal position={[0.12, -0.15, 0.12]} rotation={[0, 0, -1.2]}><capsuleGeometry args={[0.05, 0.22, 6, 12]} /></Part>
      {FLAGELLA.map((f, i) => <Flagellum key={i} {...f} phase={i * 0.8} />)}
    </group>
  )
}

export default function Giardia({ stage }) {
  return stage === 'trophozoite' ? <Trophozoite /> : <group scale={[1, 1.4, 0.85]}><Cyst /></group>
}
