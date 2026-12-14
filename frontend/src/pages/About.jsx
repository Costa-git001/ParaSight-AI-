import sources from '@shared/sources.json'

export default function About({ health }) {
  return (
    <>
      <div className="card">
        <h2>About ParaSight AI</h2>
        <p>ParaSight AI is a JKUAT Year 4 capstone prototype that combines a YOLOv8-Medium object detector for
          <i> Giardia lamblia</i>, <i>Entamoeba histolytica</i> and <i>Cryptosporidium</i> with interactive 3D parasite
          models and a virtual microscopy laboratory.</p>
        <p className="small"><b>Team:</b> John Nyongesa (mobile/web app & integration), Micah Sagero (backend, database & QA),
          Eugene Kipkoech (AI & computer vision). <b>Supervisor:</b> Mr Waweru.</p>
        <div className="alert warn small"><b>Intended use:</b> education and first-pass screening support only. It does not diagnose patients,
          recommend treatment or replace qualified laboratory confirmation. Confidence scores are model outputs, not probabilities of infection.
          Do not upload images containing patient names or identifiers.</div>
        <p className="small muted">Active model: <code>{health?.model_version || 'unknown'}</code>. The full list below is also in <code>SOURCES.md</code>.</p>
      </div>
      {sources.sections.map(sec => (
        <div className="card" key={sec.title}>
          <h2>{sec.title}</h2>
          <div style={{ overflowX: 'auto' }}>
            <table className="list small">
              <thead><tr><th>Name</th><th>Licence</th><th>How it is used</th></tr></thead>
              <tbody>{sec.items.map(it => (
                <tr key={it.name}>
                  <td>{it.url.startsWith('http') ? <a href={it.url} target="_blank" rel="noreferrer">{it.name}</a> : <>{it.name}<br /><code>{it.url}</code></>}</td>
                  <td>{it.license}</td><td>{it.use}</td>
                </tr>))}</tbody>
            </table>
          </div>
        </div>
      ))}
    </>
  )
}
