import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { TraitRows } from '../components/Charts'

export default function QuizTake() {
  const navigate = useNavigate()
  const [config, setConfig] = useState(null)
  const [answers, setAnswers] = useState([])
  const [snap, setSnap] = useState(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')

  // The server keeps no quiz session: each call sends every answer so far and gets the live state back.
  const load = useCallback(async (list) => {
    setBusy(true)
    setError('')
    try {
      setSnap(await api('/quiz/step', { method: 'POST', body: { answers: list } }))
      setAnswers(list)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    api('/quiz/config').then(setConfig).catch((e) => setError(e.message))
    load([])
  }, [load])

  const q = snap?.next_question
  const answer = useCallback((value) => { if (q && !busy) load([...answers, { item: q.item, value }]) }, [q, busy, answers, load])

  useEffect(() => {
    const onKey = (e) => { if (/^[1-5]$/.test(e.key)) answer(Number(e.key)) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [answer])

  async function finish() {
    setBusy(true)
    setError('')
    try {
      const d = await api('/quiz/attempts', { method: 'POST', body: { answers } })
      navigate(`/quiz/result/${d.attempt.id}`, { replace: true })
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  if (!snap || !config) return <main className="page" aria-busy="true"><p>{error || 'Loading'}</p></main>

  const done = snap.answered
  const settled = snap.confident || snap.reached_default
  const note = snap.confident
    ? 'Your profile has settled. You can finish now, or keep going for a little more detail.'
    : snap.reached_default
      ? `You have reached ${config.limits.default} questions. You can finish now.`
      : snap.can_finish
        ? 'You can finish any time.'
        : ''

  return (
    <main className="page narrow-page">
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={config.limits.default} aria-valuenow={Math.min(done, config.limits.default)}>
        <span style={{ width: Math.min(100, (done / config.limits.default) * 100) + '%' }} />
      </div>

      {q ? (
        <section className="card">
          <p className="hint">Question {q.index}. How much do you agree?</p>
          <h2 className="q-text">{q.text}</h2>
          <div className="likert">
            {config.scale.map((label, i) => (
              <button key={label} className="opt" disabled={busy} onClick={() => answer(i + 1)}>
                <kbd>{i + 1}</kbd>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="card">
          <h2 className="q-text">That was every question.</h2>
          <p>Finish to see your result.</p>
        </section>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="actions">
        <button className="btn btn-ghost" onClick={() => load(answers.slice(0, -1))} disabled={busy || answers.length === 0}>Previous</button>
        <button className={'btn ' + (settled || !q ? 'btn-primary' : 'btn-ghost')} onClick={finish} disabled={busy || !snap.can_finish}>
          Finish and see my result
        </button>
      </div>
      {note && <p className="hint">{note}</p>}

      {snap.estimate && (
        <section className="card">
          <h3>Your estimate so far</h3>
          <p className="hint">The shaded range is where your true score probably lies. It narrows as you answer.</p>
          <TraitRows traits={snap.estimate} compact />
        </section>
      )}
    </main>
  )
}
