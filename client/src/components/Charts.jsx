import { useState } from 'react'

const pos = (v) => ((Math.min(5, Math.max(1, v)) - 1) / 4) * 100
export const COLORS = ['#c4566b', '#e9a15b', '#6b8f71', '#5b7fb0', '#9a6bb5']

function percentileText(p) {
  const r = Math.round(p)
  return r >= 50 ? `Higher than ${r}% of people` : `Lower than ${100 - r}% of people`
}

// Score on a 1-5 scale with its 90% range shaded around it.
export function TraitRows({ traits, compact = false }) {
  return (
    <div className="traits">
      {traits.map((t) => (
        <div className="trait-row" key={t.code}>
          <div className="trait-name">
            <strong>{t.name}</strong>
            {!compact && <span className="hint">{percentileText(t.percentile)}</span>}
          </div>
          <div className="track" role="img" aria-label={`${t.name} ${t.score.toFixed(1)} out of 5`}>
            {t.lo != null && <span className="range" style={{ left: pos(t.lo) + '%', width: Math.max(2, pos(t.hi) - pos(t.lo)) + '%' }} />}
            <span className="dot" style={{ left: pos(t.score) + '%' }} />
          </div>
          <span className="trait-score">{t.score.toFixed(1)}</span>
        </div>
      ))}
    </div>
  )
}

// How the five estimates settled as more questions were answered.
export function Trajectory({ points, traits }) {
  const W = 640, H = 220, L = 34, R = 10, T = 10, B = 26
  const n = points.length
  const x = (i) => L + (n === 1 ? 0 : (i / (n - 1)) * (W - L - R))
  const y = (v) => T + (1 - (v - 1) / 4) * (H - T - B)
  return (
    <figure className="figure">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Trait estimates after each question">
        {[1, 2, 3, 4, 5].map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke="var(--line)" />
            <text x={L - 8} y={y(g) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{g}</text>
          </g>
        ))}
        {traits.map((t, k) => (
          <polyline key={t.code} fill="none" stroke={COLORS[k]} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"
            points={points.map((p, i) => `${x(i)},${y(p[t.code])}`).join(' ')} />
        ))}
        <text x={L} y={H - 6} fontSize="11" fill="var(--muted)">1</text>
        <text x={W - R} y={H - 6} fontSize="11" fill="var(--muted)" textAnchor="end">{n} questions</text>
      </svg>
      <figcaption className="legend">
        {traits.map((t, k) => (
          <span key={t.code}><i style={{ background: COLORS[k] }} />{t.name}</span>
        ))}
      </figcaption>
    </figure>
  )
}

// Leave-one-out: how much each answer moved the chosen trait's score.
export function WhyChart({ explanation, traits, scale }) {
  const [code, setCode] = useState(traits[0].code)
  const rows = (explanation[code] || []).slice(0, 6)
  const max = Math.max(0.05, ...rows.map((r) => Math.abs(r.contribution)))
  const name = traits.find((t) => t.code === code).name
  return (
    <div>
      <div className="tabs" role="group" aria-label="Choose a trait">
        {traits.map((t) => (
          <button key={t.code} className="tab" aria-pressed={t.code === code} onClick={() => setCode(t.code)}>{t.name}</button>
        ))}
      </div>
      <div className="why">
        {rows.map((r) => {
          const w = (Math.abs(r.contribution) / max) * 50
          const up = r.contribution >= 0
          return (
            <div className="why-row" key={r.item}>
              <div><strong>{r.text}</strong> <span className="hint">You answered: {scale[r.answer - 1]}</span></div>
              <div className="why-bar" aria-hidden="true">
                <span className={up ? 'up' : 'down'} style={up ? { left: '50%', width: w + '%' } : { right: '50%', width: w + '%' }} />
              </div>
              <span className="hint">{up ? 'Raised' : 'Lowered'} your {name} score by {Math.abs(r.contribution).toFixed(2)}</span>
            </div>
          )
        })}
        {rows.length === 0 && <p>Answer a few more questions to see this.</p>}
      </div>
    </div>
  )
}

const shortDate = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

// Five-axis profile on the 1-5 scale. `previous` (optional) is drawn dashed for comparison.
export function Radar({ current, previous }) {
  const W = 560, H = 430, cx = 280, cy = 215, R = 125, LR = 152, n = current.length
  const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n
  const pt = (i, v) => {
    const r = ((Math.min(5, Math.max(1, v)) - 1) / 4) * R
    return [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))]
  }
  const ring = (v) => current.map((_, i) => pt(i, v).join(',')).join(' ')
  const shape = (list) => list.map((t, i) => pt(i, t.score).join(',')).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Trait profile of your latest submitted result">
      {[1, 2, 3, 4, 5].map((v) => <polygon key={v} points={ring(v)} fill="none" stroke="var(--line)" />)}
      {current.map((t, i) => { const [x, y] = pt(i, 5); return <line key={t.code} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" /> })}
      {previous && <polygon points={shape(previous)} fill="none" stroke="var(--muted)" strokeWidth="2" strokeDasharray="5 4" />}
      <polygon points={shape(current)} fill="var(--accent)" fillOpacity="0.22" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
      {current.map((t, i) => { const [x, y] = pt(i, t.score); return <circle key={t.code} cx={x} cy={y} r="4.5" fill="var(--accent)" /> })}
      {current.map((t, i) => {
        const a = ang(i), c = Math.cos(a)
        return (
          <text key={t.code} x={cx + LR * c} y={cy + LR * Math.sin(a) + 4} fontSize="13" fontWeight="700" fill="var(--ink)"
            textAnchor={c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle'}>{t.name}</text>
        )
      })}
      {[2, 3, 4, 5].map((v) => <text key={v} x={cx + 5} y={cy - ((v - 1) / 4) * R - 3} fontSize="10" fill="var(--muted)">{v}</text>)}
    </svg>
  )
}

// Each trait across the results the person submitted, oldest to newest.
export function Trend({ subs, traits }) {
  const W = 640, H = 230, L = 34, R = 14, T = 10, B = 34
  const n = subs.length
  const x = (i) => (n === 1 ? (L + W - R) / 2 : L + (i / (n - 1)) * (W - L - R))
  const y = (v) => T + (1 - (v - 1) / 4) * (H - T - B)
  const score = (s, code) => s.traits.find((t) => t.code === code)?.score
  const labelled = n <= 6 ? subs.map((_, i) => i) : [0, n - 1]
  return (
    <figure className="figure">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Trait scores across your submitted results">
        {[1, 2, 3, 4, 5].map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke="var(--line)" />
            <text x={L - 8} y={y(g) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{g}</text>
          </g>
        ))}
        {traits.map((t, k) => {
          const pts = subs.map((s, i) => [x(i), y(score(s, t.code) ?? 3)])
          return (
            <g key={t.code} stroke={COLORS[k]} fill={COLORS[k]}>
              {n > 1 && <polyline fill="none" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" points={pts.map((p) => p.join(',')).join(' ')} />}
              {pts.map(([px, py], i) => <circle key={i} cx={px} cy={py} r="3.8" stroke="none" />)}
            </g>
          )
        })}
        {labelled.map((i) => (
          <text key={i} x={x(i)} y={H - 10} fontSize="11" fill="var(--muted)" textAnchor={i === 0 && n > 1 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle'}>{shortDate(subs[i].submittedAt)}</text>
        ))}
      </svg>
      <figcaption className="legend">
        {traits.map((t, k) => <span key={t.code}><i style={{ background: COLORS[k] }} />{t.name}</span>)}
      </figcaption>
    </figure>
  )
}

export const MOOD_COLORS = { Happy: '#e9a15b', Calm: '#6b8f71', Tired: '#5b7fb0', Anxious: '#c4566b', Low: '#8a7a90' }

function weekStart(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)) // weeks start on Monday
  return x
}

// How many entries carried each mood, per week, for the last 12 weeks. Counts only: no mood is ranked above another.
export function MoodBars({ events, moods }) {
  const weeks = 12, W = 640, H = 230, L = 30, R = 8, T = 10, B = 30
  const start = weekStart(new Date())
  start.setDate(start.getDate() - 7 * (weeks - 1))
  const cols = Array.from({ length: weeks }, () => Object.fromEntries(moods.map((m) => [m, 0])))
  for (const e of events) {
    const i = Math.round((weekStart(e.createdAt) - start) / (7 * 864e5))
    if (i >= 0 && i < weeks && e.mood in cols[i]) cols[i][e.mood] += 1
  }
  const totals = cols.map((c) => moods.reduce((s, m) => s + c[m], 0))
  const max = Math.max(2, ...totals)
  const slot = (W - L - R) / weeks
  const bw = slot * 0.62
  const y = (v) => T + (1 - v / max) * (H - T - B)
  return (
    <figure className="figure">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Entries per week by mood">
        {[0, Math.round(max / 2), max].map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke="var(--line)" />
            <text x={L - 8} y={y(g) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{g}</text>
          </g>
        ))}
        {cols.map((c, i) => {
          let acc = 0
          return (
            <g key={i}>
              {moods.map((m) => {
                if (!c[m]) return null
                const top = y(acc + c[m]), h = y(acc) - top
                acc += c[m]
                return <rect key={m} x={L + i * slot + (slot - bw) / 2} y={top} width={bw} height={Math.max(1, h - 1)} rx="3" fill={MOOD_COLORS[m]} />
              })}
              {i % 2 === 0 && (
                <text x={L + i * slot + slot / 2} y={H - 10} fontSize="10" fill="var(--muted)" textAnchor="middle">
                  {shortDate(new Date(start.getTime() + i * 7 * 864e5))}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <figcaption className="legend">
        {moods.map((m) => <span key={m}><i style={{ background: MOOD_COLORS[m] }} />{m}</span>)}
      </figcaption>
    </figure>
  )
}
