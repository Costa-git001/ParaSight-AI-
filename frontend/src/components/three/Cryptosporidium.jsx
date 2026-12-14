import { arc, Part, Tube } from './common.jsx'

// Cryptosporidium spp. Oocyst: round, 4.2-5.4 um, thick refractile wall, 4 sporozoites + residual body.
// Shown enlarged; the overlay states the true size. Sporozoite: crescent, posterior nucleus, apical complex. (CDC DPDx)

const SPOROZOITES = [
  { pts: arc(0.55, 20, 160, 12, 0.15), rot: [0, 0, 0] },
  { pts: arc(0.55, 20, 160, 12, -0.15), rot: [0, 0, Math.PI] },
  { pts: arc(0.5, 30, 150, 12, 0), rot: [Math.PI / 2, 0, 0.6] },
  { pts: arc(0.5, 30, 150, 12, 0), rot: [-Math.PI / 2, 0, -0.8] },
]

function Oocyst() {
  return (
    <group>
      <Part feature={['wall', 'size']} wall color="#f2a3b6" roughness={0.15}><sphereGeometry args={[1, 48, 32]} /></Part>
      <Part feature={['wall', 'size']} color="#e07a95" opacity={0.25} scale={0.9}><sphereGeometry args={[1, 32, 24]} /></Part>
      {SPOROZOITES.map((s, i) => (
        <group key={i} rotation={s.rot}><Tube points={s.pts} radius={0.085} feature="sporozoites" color="#b03a5b" internal /></group>
      ))}
      {[[0.1, -0.1, 0.2], [0.18, -0.02, 0.12], [0.05, -0.2, 0.1], [0.2, -0.16, 0.25], [0.12, -0.05, 0.3]].map((p, i) => (
        <Part key={i} feature="residual" color="#6b2a3d" internal position={p}><sphereGeometry args={[0.07, 12, 8]} /></Part>
      ))}
    </group>
  )
}

function Sporozoite() {
  const body = arc(1.3, 25, 155, 20, 0)
  return (
    <group position={[0, -0.6, 0]}>
      <Tube points={body} radius={0.26} feature={['body', 'wall']} color="#e88aa3" wall />
      <Part feature="nucleus" color="#5b2a6e" internal position={[Math.cos(2.5) * 1.3, Math.sin(2.5) * 1.3, 0]}><sphereGeometry args={[0.17, 20, 14]} /></Part>
      <Part feature="apical" color="#ffd1dc" position={[Math.cos(0.45) * 1.3 + 0.05, Math.sin(0.45) * 1.3 - 0.12, 0]} rotation={[0, 0, -0.9]}>
        <coneGeometry args={[0.17, 0.4, 20]} />
      </Part>
    </group>
  )
}

export default function Cryptosporidium({ stage }) {
  return stage === 'sporozoite' ? <Sporozoite /> : <Oocyst />
}
