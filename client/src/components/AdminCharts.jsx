import { COLORS } from './Charts'

export function Stat({ label, value, hint }) {
  return (
    <div className="stat">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
      {hint && <span className="hint">{hint}</span>}
    </div>
  )
}

// Faction sizes.
export function HBars({ items }) {
  const max = Math.max(1, ...items.map((i) => i.count))
  return (
    <div className="hbars">
      {items.map((it) => (
        <div className="hbar-row" key={it.id}>
          <span className="hbar-label"><i style={{ background: COLORS[it.id % COLORS.length] }} />{it.name}</span>
          <div className="bar"><div className="bar-fill" style={{ width: (it.count / max) * 100 + '%', minWidth: it.count ? 6 : 0 }} /></div>
          <strong>{it.count}</strong>
        </div>
      ))}
    </div>
  )
}

// Distribution of one trait across members' latest submitted results (eight half-point bins from 1 to 5).
export function Histogram({ name, bins, mean, n }) {
  const W = 220, H = 100, L = 6, R = 6, T = 6, B = 20
  const max = Math.max(1, ...bins)
  const bw = (W - L - R) / bins.length
  const x = (v) => L + ((v - 1) / 4) * (W - L - R)
  return (
    <figure className="figure hist">
      <figcaption><strong>{name}</strong> <span className="hint">{n ? `mean ${mean.toFixed(2)}, ${n} ${n === 1 ? 'member' : 'members'}` : 'no data yet'}</span></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name} score distribution`}>
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--line)" />
        {bins.map((c, i) => {
          const h = (c / max) * (H - T - B)
          return c ? <rect key={i} x={L + i * bw + 1} y={H - B - h} width={bw - 2} height={h} rx="2" fill="var(--accent)" fillOpacity="0.85" /> : null
        })}
        {n > 0 && <line x1={x(mean)} x2={x(mean)} y1={T} y2={H - B} stroke="var(--amber)" strokeWidth="2" strokeDasharray="4 3" />}
        {[1, 3, 5].map((v) => <text key={v} x={x(v)} y={H - 6} fontSize="10" fill="var(--muted)" textAnchor="middle">{v}</text>)}
      </svg>
    </figure>
  )
}

const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }

// Submitted results per day, last 30 days (counts only, no identities).
export function DayBars({ times }) {
  const days = 30, W = 640, H = 170, L = 28, R = 6, T = 8, B = 24
  const start = dayStart(Date.now() - (days - 1) * 864e5)
  const counts = Array(days).fill(0)
  for (const t of times) {
    const i = Math.round((dayStart(t) - start) / 864e5)
    if (i >= 0 && i < days) counts[i] += 1
  }
  const max = Math.max(2, ...counts)
  const slot = (W - L - R) / days
  const y = (v) => T + (1 - v / max) * (H - T - B)
  const label = (i) => new Date(start.getTime() + i * 864e5).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  return (
    <figure className="figure">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Submitted results per day">
        {[0, Math.round(max / 2), max].map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke="var(--line)" />
            <text x={L - 8} y={y(g) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{g}</text>
          </g>
        ))}
        {counts.map((c, i) => c ? <rect key={i} x={L + i * slot + slot * 0.15} y={y(c)} width={slot * 0.7} height={y(0) - y(c)} rx="2" fill="var(--accent)" /> : null)}
        {[0, 14, 29].map((i) => <text key={i} x={L + i * slot + slot / 2} y={H - 8} fontSize="10" fill="var(--muted)" textAnchor={i === 0 ? 'start' : i === 29 ? 'end' : 'middle'}>{label(i)}</text>)}
      </svg>
    </figure>
  )
}
