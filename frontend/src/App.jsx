import { NavLink, Route, Routes } from 'react-router-dom'
import { lazy, Suspense, useEffect, useState } from 'react'
import { api } from './lib/api.js'
import Dashboard from './pages/Dashboard.jsx'
import Analyze from './pages/Analyze.jsx'
import Result from './pages/Result.jsx'
import History from './pages/History.jsx'
import About from './pages/About.jsx'

// 3D-heavy pages are code-split so the upload workflow loads fast on phones.
const Explorer = lazy(() => import('./pages/Explorer.jsx'))
const VirtualLab = lazy(() => import('./pages/VirtualLab.jsx'))

const NAV = [
  ['/', 'Dashboard'], ['/analyze', 'Analyse image'], ['/history', 'History & review'],
  ['/explorer', '3D explorer'], ['/lab', 'Virtual lab'], ['/about', 'About & sources'],
]

export default function App() {
  const [health, setHealth] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => { api.health().then(setHealth).catch(() => setHealth({ offline: true })) }, [])

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand" onClick={() => setMenuOpen(false)}>
          <img src="/favicon.svg" alt="" width="30" height="30" /> ParaSight <span>AI</span>
        </NavLink>
        <button className="menu-btn" aria-label="Menu" onClick={() => setMenuOpen(o => !o)}>☰</button>
        <nav className={menuOpen ? 'open' : ''}>
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setMenuOpen(false)}>{label}</NavLink>
          ))}
        </nav>
        <ModelBadge health={health} />
      </header>
      {health?.is_demo_model && (
        <div className="demo-banner" role="alert">
          DEMO DETECTOR ACTIVE - predictions come from a rule-based placeholder, not the trained YOLOv8 model.
          Install <code>backend/models/best.pt</code> (see README) for real AI results.
        </div>
      )}
      <main>
        <Suspense fallback={<div className="card">Loading 3D engine...</div>}>
          <Routes>
            <Route path="/" element={<Dashboard health={health} />} />
            <Route path="/analyze" element={<Analyze />} />
            <Route path="/results/:id" element={<Result />} />
            <Route path="/history" element={<History />} />
            <Route path="/explorer" element={<Explorer />} />
            <Route path="/explorer/:parasite" element={<Explorer />} />
            <Route path="/lab" element={<VirtualLab />} />
            <Route path="/about" element={<About health={health} />} />
            <Route path="*" element={<div className="card"><h2>Page not found</h2></div>} />
          </Routes>
        </Suspense>
      </main>
      <footer className="footer">
        ParaSight AI - educational and screening-support prototype. Not a diagnostic device; every AI result
        requires confirmation by a qualified laboratory professional.
      </footer>
    </div>
  )
}

function ModelBadge({ health }) {
  if (!health) return <span className="badge muted">connecting...</span>
  if (health.offline) return <span className="badge bad" title="Start the backend on port 8000">API offline</span>
  return (
    <span className={`badge ${health.is_demo_model ? 'warn' : 'good'}`} title={health.model_version}>
      {health.is_demo_model ? 'Demo model' : 'Model ready'}
    </span>
  )
}
