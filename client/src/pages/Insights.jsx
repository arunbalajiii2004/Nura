import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { fmtDate } from '../format'
import { MOODS } from '../moods'
import { MoodBars, Radar, TraitRows, Trend } from '../components/Charts'

export default function Insights() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api('/insights').then(setData).catch((e) => setError(e.message)) }, [])

  if (!data) return <main className="page" aria-busy="true"><p className={error ? 'form-error' : ''}>{error || 'Loading'}</p></main>

  const subs = data.submissions
  const latest = subs.at(-1)
  const before = subs.length > 1 ? subs.at(-2) : null
  const previous = before && latest.traits.map((c) => before.traits.find((t) => t.code === c.code)).filter(Boolean)
  const moodCounts = MOODS.map((m) => [m, data.moods.filter((e) => e.mood === m).length])

  return (
    <main className="page">
      <header>
        <h2>Insights</h2>
        <p className="hint">Only you can see this page. It is built from the quiz results you submitted and the moods you tagged on journal entries.</p>
      </header>

      <section className="card">
        <h3>Your latest result</h3>
        {!latest ? (
          <p>Submit a quiz result to see your trait profile here. <Link to="/quiz">Go to the quiz</Link></p>
        ) : (
          <>
            <p className="hint">{latest.segmentName}, submitted {fmtDate(latest.submittedAt)}.</p>
            <div className="two-col">
              <Radar current={latest.traits} previous={previous} />
              <div>
                <TraitRows traits={latest.traits} compact />
                {previous && <p className="hint">The dashed outline is your previous submitted result.</p>}
              </div>
            </div>
          </>
        )}
      </section>

      {latest && (
        <section className="card">
          <h3>How your results changed</h3>
          {subs.length < 2 && <p className="hint">Submit another result later to see how your scores change over time.</p>}
          {subs.length > 1 && <Trend subs={subs} traits={latest.traits} />}
          <div className="attempts">
            {[...subs].reverse().map((s) => (
              <Link key={s.id} to={`/quiz/result/${s.id}`} className="attempt">
                <span><strong>{s.segmentName}</strong><span className="hint">{fmtDate(s.submittedAt)} · {s.nAnswers} questions</span></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <h3>Mood over the last 12 weeks</h3>
        {data.moods.length === 0 ? (
          <p>Tag a mood on your journal entries and your pattern will show up here. <Link to="/journal/new">Write an entry</Link></p>
        ) : (
          <>
            <p className="hint">Each bar counts the entries you tagged that week. No mood is ranked above another.</p>
            <MoodBars events={data.moods} moods={MOODS} />
            <p className="hint">
              {moodCounts.filter(([, n]) => n).map(([m, n]) => `${m} ${n}`).join(' · ')}. {data.entries.last30Days} entries in the last 30 days, {data.entries.total} in total.
            </p>
          </>
        )}
      </section>
    </main>
  )
}
