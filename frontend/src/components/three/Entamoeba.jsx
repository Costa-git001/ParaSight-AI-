import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Granules, Nucleus, Part, useFeatures } from './common.jsx'

// Entamoeba histolytica. Cyst: spherical 12-15 um, 4 nuclei with central karyosome and fine peripheral
// chromatin, chromatoid bodies with blunt rounded ends. Trophozoite: 15-20 um, single nucleus,
// ingested RBCs, pseudopodia, finely granular cytoplasm. (CDC DPDx)

function Cyst() {
  return (
    <group>
      <Part feature="wall" wall color="#e9cf9a" roughness={0.25}><sphereGeometry args={[1.25, 48, 32]} /></Part>
      <Granules count={300} radius={1.05} color="#f3e2bd" />
      {[[-0.45, 0.4, 0.2], [0.45, 0.42, -0.1], [-0.35, -0.45, -0.2], [0.42, -0.38, 0.25]].map((p, i) => (
        <Nucleus key={i} position={p} radius={0.24} karyosome={0.055} feature="nuclei" karyoFeature="karyosome" chromFeature="chromatin" />
      ))}
      {/* chromatoid bodies: sausage-shaped with blunt, rounded ends (CapsuleGeometry is exactly that) */}
      <Part feature="chromatoid" color="#4a3570" internal position={[0.05, 0.02, 0.45]} rotation={[0, 0, 0.3]}><capsuleGeometry args={[0.09, 0.7, 8, 16]} /></Part>
      <Part feature="chromatoid" color="#4a3570" internal position={[-0.1, 0.05, -0.5]} rotation={[0.4, 0, -0.6]}><capsuleGeometry args={[0.07, 0.45, 8, 16]} /></Part>
    </group>
  )
}

function AmoeboidBody() {
  const mesh = useRef()
  const { highlight, select, wallOpacity } = useFeatures()
  const mat = useRef()
  const { geo, base, normals } = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1.3, 12)
    return { geo: g, base: g.attributes.position.array.slice(), normals: g.attributes.position.array.slice() }
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const pos = geo.attributes.position.array
    // two pseudopodia extending and retracting in slowly rotating directions
    const d1 = new THREE.Vector3(Math.cos(t * 0.3), 0.3 * Math.sin(t * 0.5), Math.sin(t * 0.3)).normalize()
    const d2 = new THREE.Vector3(-Math.sin(t * 0.21), -0.4, Math.cos(t * 0.21)).normalize()
    const a1 = 0.55 + 0.35 * Math.sin(t * 0.9), a2 = 0.35 + 0.25 * Math.sin(t * 0.7 + 2)
    for (let i = 0; i < pos.length; i += 3) {
      const nx = normals[i] / 1.3, ny = normals[i + 1] / 1.3, nz = normals[i + 2] / 1.3
      const lobe = a1 * Math.pow(Math.max(0, nx * d1.x + ny * d1.y + nz * d1.z), 8) + a2 * Math.pow(Math.max(0, nx * d2.x + ny * d2.y + nz * d2.z), 8)
      const ripple = 0.04 * Math.sin(nx * 6 + t * 1.5) * Math.cos(nz * 5 + t)
      const s = 1 + lobe + ripple
      pos[i] = base[i] * s; pos[i + 1] = base[i + 1] * s * 0.8; pos[i + 2] = base[i + 2] * s
    }
    geo.attributes.position.needsUpdate = true
    geo.computeVertexNormals()
    if (mat.current) mat.current.emissiveIntensity = highlight === 'pseudopod' ? 0.5 + 0.3 * Math.sin(t * 5) : 0
  })
  return (
    <mesh ref={mesh} geometry={geo} onClick={(e) => { e.stopPropagation(); select('pseudopod') }}>
      <meshStandardMaterial ref={mat} color="#d9c7a0" emissive="#fff3b0" emissiveIntensity={0} roughness={0.5}
        transparent opacity={Math.max(0.2, wallOpacity)} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

function Trophozoite() {
  return (
    <group>
      <AmoeboidBody />
      <Granules count={700} radius={1.05} scale={[1, 0.8, 1]} color="#efe3c7" size={0.022} feature="cytoplasm" />
      <Nucleus position={[0.1, 0.1, 0.1]} radius={0.3} karyosome={0.07} feature="nucleus" />
      {[[-0.55, -0.15, 0.3], [0.5, -0.2, -0.35], [-0.2, 0.25, -0.55]].map((p, i) => (
        <Part key={i} feature="rbc" color="#c0392b" internal position={p} rotation={[i, i * 0.7, 0]} scale={[1, 0.35, 1]}>
          <sphereGeometry args={[0.17, 20, 12]} />
        </Part>
      ))}
    </group>
  )
}

export default function Entamoeba({ stage }) {
  return stage === 'trophozoite' ? <Trophozoite /> : <Cyst />
}
