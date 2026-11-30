import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { fmtDate } from '../format'

export default function Journal() {
  const [entries, setEntries] = useState(null)
  const [prompts, setPrompts] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/journal/entries').then((d) => setEntries(d.entries)).catch((e) => setError(e.message))
    api('/journal/prompts').then(setPrompts).catch(() => {})
  }, [])

  return (
    <main className="page">
      <header className="page-head">
        <div>
          <h2>Your journal</h2>
          <p className="hint">Only you can read what is written here.</p>
        </div>
        <Link to="/journal/new" className="btn btn-primary">New entry</Link>
      </header>

      {prompts && (
        <section className="card">
          <h3>Need a place to start?</h3>
          {prompts.basis && <p className="hint">Chosen from your latest submitted result.</p>}
          <div className="prompt-list">
            {prompts.prompts.map((p) => (
              <Link key={p} to="/journal/new" state={{ prompt: p }} className="prompt">{p}</Link>
            ))}
          </div>
        </section>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}
      {entries && entries.length === 0 && <p>No entries yet. Your first one can be a single sentence.</p>}

      <div className="entries">
        {entries?.map((e) => (
          <Link key={e.id} to={`/journal/${e.id}`} className="entry-item">
            <div>
              <div className="meta">
                <span className="hint">{fmtDate(e.createdAt)}</span>
                {e.mood && <span className="chip">{e.mood}</span>}
              </div>
              {e.title && <strong>{e.title}</strong>}
              <p>{e.excerpt}</p>
            </div>
            {e.hasImage && <img src={`/api/journal/entries/${e.id}/image?v=${new Date(e.updatedAt).getTime()}`} alt="" loading="lazy" />}
          </Link>
        ))}
      </div>

      <p className="hint">Nura is for self-reflection. It is not treatment, and it does not replace professional support.</p>
    </main>
  )
}
