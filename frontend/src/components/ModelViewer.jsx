import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import { FeatureCtx, Float } from './three/common.jsx'
import Giardia from './three/Giardia.jsx'
import Entamoeba from './three/Entamoeba.jsx'
import Cryptosporidium from './three/Cryptosporidium.jsx'
import { byKey } from '../lib/parasites.js'

const MODELS = { giardia: Giardia, entamoeba_histolytica: Entamoeba, cryptosporidium: Cryptosporidium }

/**
 * Interactive WebGL viewer. Works controlled (Explorer passes every prop) or uncontrolled (compact mode on the
 * result page, with its own stage toggle).
 */
export default function ModelViewer({
  parasiteKey, compact = false, stage: stageProp, highlight: hlProp, onHighlight, showInternal = true,
  wallOpacity = 0.35, autoRotate = true, zoom = 1,
}) {
  const info = byKey[parasiteKey]
  const [stageLocal, setStageLocal] = useState(info?.stages[0].key)
  const [hlLocal, setHlLocal] = useState(null)
  const stage = stageProp ?? stageLocal
  const highlight = hlProp !== undefined ? hlProp : hlLocal
  const select = onHighlight || ((k) => setHlLocal(h => (h === k ? null : k)))
  const Model = MODELS[parasiteKey]
  if (!Model || !info) return null
  const stageInfo = info.stages.find(s => s.key === stage) || info.stages[0]

  return (
    <div className={`viewer ${compact ? 'compact' : ''}`}>
      <Canvas camera={{ position: [0, 0.4, 5.2 / zoom], fov: 45 }} dpr={[1, 2]} onPointerMissed={() => select(null)}>
        <color attach="background" args={['#0b1820']} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[3, 4, 5]} intensity={1.4} />
        <directionalLight position={[-4, -2, -3]} intensity={0.5} color="#7fd6d6" />
        <pointLight position={[0, 0, 3]} intensity={0.6} />
        <FeatureCtx.Provider value={{ highlight, select, showInternal, wallOpacity }}>
          <Suspense fallback={null}>
            <Float><Model stage={stageInfo.key} /></Float>
          </Suspense>
        </FeatureCtx.Provider>
        <ContactShadows position={[0, -2.1, 0]} opacity={0.35} scale={8} blur={2.5} far={4} />
        <OrbitControls enablePan={false} autoRotate={autoRotate} autoRotateSpeed={0.8} minDistance={2} maxDistance={10} />
      </Canvas>
      <div className="overlay">
        <b style={{ color: info.accent }}>{info.display_name}</b> - {stageInfo.label}<br />
        Real size: {stageInfo.size_um} µm (model enlarged)
      </div>
      <div className="hint">Drag to rotate · scroll/pinch to zoom · click a structure</div>
      {compact && info.stages.length > 1 && (
        <div style={{ position: 'absolute', right: '.7rem', top: '.6rem' }} className="chips">
          {info.stages.map(s => (
            <button key={s.key} className={`chip ${s.key === stage ? 'on' : ''}`} onClick={() => setStageLocal(s.key)}>{s.label}</button>
          ))}
        </div>
      )}
    </div>
  )
}
