import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { fmtDate } from '../format'
import { MOODS } from '../moods'

const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export default function JournalEditor() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const startPrompt = useLocation().state?.prompt
  const [title, setTitle] = useState('')
  const [body, setBody] = useState(startPrompt ? startPrompt + '\n\n' : '')
  const [mood, setMood] = useState(null)
  const [saved, setSaved] = useState(null)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [prompts, setPrompts] = useState([])
  const [loading, setLoading] = useState(!isNew)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isNew) return
    api(`/journal/entries/${id}`)
      .then(({ entry }) => { setSaved(entry); setTitle(entry.title); setBody(entry.body); setMood(entry.mood) })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, isNew])

  useEffect(() => {
    if (isNew && !startPrompt) api('/journal/prompts').then((d) => setPrompts(d.prompts)).catch(() => {})
  }, [isNew, startPrompt])

  useEffect(() => {
    if (!file) { setPreview(null); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function pick(e) {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    if (!TYPES.includes(f.type)) return setError('Use a JPEG, PNG, WebP or GIF image.')
    if (f.size > MAX_BYTES) return setError('Image must be 5 MB or smaller.')
    setError('')
    setFile(f)
    setRemoveImage(false)
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const form = new FormData()
      form.append('title', title)
      form.append('body', body)
      form.append('mood', mood || '')
      if (file) form.append('image', file)
      if (removeImage) form.append('removeImage', '1')
      await api(isNew ? '/journal/entries' : `/journal/entries/${id}`, { method: isNew ? 'POST' : 'PUT', body: form })
      navigate('/journal')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm('Delete this entry and its photo? This cannot be undone.')) return
    setBusy(true)
    try {
      await api(`/journal/entries/${id}`, { method: 'DELETE' })
      navigate('/journal', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  if (loading) return <main className="page" aria-busy="true"><p className={error ? 'form-error' : ''}>{error || 'Loading'}</p></main>
  if (!isNew && !saved) return <main className="page"><p className="form-error">{error}</p><Link to="/journal" className="btn btn-ghost">Back to journal</Link></main>

  const shown = preview || (saved?.hasImage && !removeImage ? `/api/journal/entries/${id}/image?v=${new Date(saved.updatedAt).getTime()}` : null)

  return (
    <main className="page narrow-page">
      <header>
        <h2>{isNew ? 'New entry' : 'Edit entry'}</h2>
        {saved && <p className="hint">Written {fmtDate(saved.createdAt)}</p>}
      </header>

      <form className="editor" onSubmit={save}>
        {isNew && prompts.length > 0 && !body && (
          <div className="card">
            <p className="hint">Need a place to start? Tap one.</p>
            <div className="prompt-list">
              {prompts.map((p) => (
                <button type="button" key={p} className="prompt" onClick={() => setBody(p + '\n\n')}>{p}</button>
              ))}
            </div>
          </div>
        )}

        <label className="field">
          Title (optional)
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </label>

        <div className="field">
          How are you feeling? (optional)
          <div className="chips" role="group" aria-label="Mood">
            {MOODS.map((m) => (
              <button type="button" key={m} className={'chip' + (mood === m ? ' on' : '')} aria-pressed={mood === m} onClick={() => setMood(mood === m ? null : m)}>{m}</button>
            ))}
          </div>
        </div>

        <label className="field">
          Write
          <textarea className="paper" value={body} onChange={(e) => setBody(e.target.value)} rows={12} maxLength={20000} required autoFocus />
        </label>

        <div className="field">
          Photo (optional)
          {shown && <img className="photo-preview" src={shown} alt="Attached to this entry" />}
          <div className="actions">
            <label className="btn btn-ghost">
              {shown ? 'Change photo' : 'Add a photo'}
              <input type="file" accept={TYPES.join(',')} onChange={pick} hidden />
            </label>
            {shown && <button type="button" className="btn btn-ghost" onClick={() => { setFile(null); setRemoveImage(true) }}>Remove photo</button>}
          </div>
          <span className="hint">JPEG, PNG, WebP or GIF, up to 5 MB. Only you can see it.</span>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="actions">
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving' : 'Save entry'}</button>
          <Link to="/journal" className="btn btn-ghost">Cancel</Link>
          {!isNew && <button type="button" className="btn btn-ghost" onClick={remove} disabled={busy}>Delete entry</button>}
        </div>
      </form>
    </main>
  )
}
