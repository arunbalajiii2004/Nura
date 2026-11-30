import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { fmtDate } from '../format'
import { TraitRows, Trajectory, WhyChart } from '../components/Charts'

export default function QuizResult() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState(null)
  const [scale, setScale] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api(`/quiz/attempts/${id}`).then((d) => setAttempt(d.attempt)).catch((e) => setError(e.message))
    api('/quiz/config').then((c) => setScale(c.scale)).catch(() => {})
  }, [id])

  async function act(fn) {
    setBusy(true)
    setError('')
    try { await fn() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const submit = () => act(async () => setAttempt((await api(`/quiz/attempts/${id}/submit`, { method: 'POST' })).attempt))
  const remove = () => {
    if (!window.confirm('Delete this attempt? This cannot be undone.')) return
    act(async () => { await api(`/quiz/attempts/${id}`, { method: 'DELETE' }); navigate('/quiz', { replace: true }) })
  }

  if (!attempt) return <main className="page" aria-busy="true"><p className={error ? 'form-error' : ''}>{error || 'Loading'}</p></main>
  const r = attempt.result

  return (
    <main className="page">
      <header>
        <p className="hint">{fmtDate(attempt.createdAt)} · {attempt.nAnswers} questions</p>
        <h2>{r.segment.name}</h2>
        <p>{r.segment.description}</p>
        <p className="hint">
          {r.confident
            ? 'The estimate had settled when you finished.'
            : 'There was still some uncertainty when you finished. A few more questions would narrow the ranges.'}
        </p>
      </header>

      <section className="card">
        <h3>Your traits</h3>
        <p className="hint">Scores run from 1 to 5. The shaded range is a 90% range for where your true score probably lies.</p>
        <TraitRows traits={r.traits} />
      </section>

      <section className="card">
        <h3>Why these scores</h3>
        <p className="hint">Each bar shows how much one of your answers moved the score for the trait you pick.</p>
        <WhyChart explanation={r.explanation} traits={r.traits} scale={scale.length ? scale : ['1', '2', '3', '4', '5']} />
      </section>

      <section className="card">
        <h3>Closest profile groups</h3>
        <p className="hint">Profiles are groups found by clustering many people's scores. You can sit between several.</p>
        {r.memberships.slice(0, 3).map((m) => (
          <div className="bar-row" key={m.id}>
            <span>{m.name} <span className="hint">{Math.round(m.p * 100)}%</span></span>
            <div className="bar"><div className="bar-fill" style={{ width: Math.max(2, m.p * 100) + '%' }} /></div>
          </div>
        ))}
      </section>

      <section className="card">
        <h3>How your estimate settled</h3>
        <Trajectory points={r.trajectory} traits={r.traits} />
        {r.accuracy?.r2 != null && (
          <p className="hint">Model accuracy at {attempt.nAnswers} questions on held-out data: R² {r.accuracy.r2.toFixed(2)}.</p>
        )}
      </section>

      <section className="card">
        <h3>Does this sound like you?</h3>
        {attempt.submittedAt ? (
          <p>You submitted this result on {fmtDate(attempt.submittedAt)}.</p>
        ) : (
          <p>
            Submit the result that feels most like you. Your latest submission is the one Nura uses for your profile. The admin can see which result you submitted and when, never your journal.
          </p>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="actions">
          {!attempt.submittedAt && <button className="btn btn-primary" onClick={submit} disabled={busy}>This describes me</button>}
          <Link to="/quiz/take" className="btn btn-ghost">Take it again</Link>
          <Link to="/quiz" className="btn btn-ghost">All attempts</Link>
          {!attempt.submittedAt && <button className="btn btn-ghost" onClick={remove} disabled={busy}>Delete this attempt</button>}
        </div>
      </section>
    </main>
  )
}
