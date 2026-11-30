import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { fmtDate } from '../format'

export default function Quiz() {
  const [attempts, setAttempts] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api('/quiz/attempts').then((d) => setAttempts(d.attempts)).catch((e) => setError(e.message))
  }, [])

  return (
    <main className="page">
      <header>
        <h2>Understand yourself in about ten questions.</h2>
        <p>
          Nura picks each question from your earlier answers and stops when its estimate has settled. Take the quiz as often as you like, then submit the result that feels most like you.
        </p>
        <div className="actions"><Link to="/quiz/take" className="btn btn-primary">Start the quiz</Link></div>
      </header>

      <section>
        <h3>Your attempts</h3>
        {error && <p className="form-error" role="alert">{error}</p>}
        {attempts && attempts.length === 0 && <p>No attempts yet. Your first one will show up here.</p>}
        <div className="attempts">
          {attempts?.map((a) => (
            <Link key={a.id} to={`/quiz/result/${a.id}`} className="attempt">
              <span>
                <strong>{a.segmentName}</strong>
                <span className="hint">{fmtDate(a.createdAt)} · {a.nAnswers} questions</span>
              </span>
              {a.submittedAt && <span className="badge">Submitted</span>}
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
