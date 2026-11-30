import { useEffect, useState } from 'react'
import { api } from '../api'
import { fmtDate } from '../format'
import { DayBars, HBars, Histogram, Stat } from '../components/AdminCharts'

const pct = (x) => (x == null ? '-' : Math.round(x * 100) + '%')
const CODES = [['EXT', 'Ext'], ['EST', 'Neu'], ['AGR', 'Agr'], ['CSN', 'Con'], ['OPN', 'Opn']]

function Overview() {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api('/admin/overview').then(setD).catch((e) => setError(e.message)) }, [])
  if (!d) return <p className={error ? 'form-error' : ''}>{error || 'Loading'}</p>
  const t = d.totals
  return (
    <>
      <div className="stats">
        <Stat label="Members" value={t.users} />
        <Stat label="With a submitted result" value={t.usersWithSubmission} />
        <Stat label="Quiz attempts" value={t.attempts} hint={`${t.submissions} submitted`} />
        <Stat label="Average questions per attempt" value={t.avgQuestions == null ? '-' : t.avgQuestions.toFixed(1)} />
        <Stat label="Finished with a settled estimate" value={pct(t.confidentShare)} hint="the model's adaptive stop" />
      </div>
      <section className="card">
        <h3>Faction sizes</h3>
        <p className="hint">Members grouped by the segment of their latest submitted result.</p>
        {d.factions.length ? <HBars items={d.factions} /> : <p>No factions yet.</p>}
      </section>
      <section className="card">
        <h3>Trait distributions</h3>
        <p className="hint">Each member's latest submitted result, scores from 1 to 5. The dashed line is the mean.</p>
        <div className="hist-grid">{d.traits.map((tr) => <Histogram key={tr.code} {...tr} />)}</div>
      </section>
      <section className="card">
        <h3>Results submitted per day</h3>
        <p className="hint">Last 30 days.</p>
        <DayBars times={d.submissionTimes} />
      </section>
    </>
  )
}

function Users({ onViewSubmissions }) {
  const [q, setQ] = useState('')
  const [users, setUsers] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => {
      api(`/admin/users?q=${encodeURIComponent(q)}`).then((d) => setUsers(d.users)).catch((e) => setError(e.message))
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  const open = users?.find((u) => u.id === openId)

  async function moderate(u, patch) {
    setBusy(true)
    setError('')
    try {
      const r = await api(`/admin/users/${u.id}/moderation`, { method: 'PATCH', body: patch })
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, bioHidden: r.bioHidden, avatarHidden: r.avatarHidden } : x)))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <label className="field">
        <span className="sr-only">Search members</span>
        <input type="search" placeholder="Search by username or email" value={q} onChange={(e) => setQ(e.target.value)} maxLength={40} />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Member</th><th>Email</th><th>Joined</th><th>Faction</th><th>Attempts</th><th>Submitted</th><th>Last submitted</th><th>Moderation</th></tr></thead>
          <tbody>
            {users?.map((u) => (
              <tr key={u.id} className={'selectable' + (u.id === openId ? ' sel' : '')} onClick={() => setOpenId(u.id === openId ? null : u.id)}>
                <td><strong>{u.username}</strong></td>
                <td>{u.email}</td>
                <td>{fmtDate(u.joinedAt)}</td>
                <td>{u.factionName || '-'}</td>
                <td>{u.attempts}</td>
                <td>{u.submissions}</td>
                <td>{u.lastSubmittedAt ? fmtDate(u.lastSubmittedAt) : '-'}</td>
                <td>{u.bioHidden || u.avatarHidden ? 'Something hidden' : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {users && users.length === 0 && <p>No members found.</p>}
      <p className="hint">Select a member to review their public profile.</p>

      {open && (
        <section className="card">
          <h3>{open.username}</h3>
          <div className="profile-head">
            <span className="avatar" style={{ width: 96, height: 96, fontSize: 36 }}>
              {open.hasAvatar ? <img src={`/api/admin/users/${open.id}/avatar`} alt={`Profile picture of ${open.username}`} /> : open.username.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <p><strong>Bio:</strong> {open.bio || <span className="hint">none</span>}</p>
              <p className="hint">{open.listed ? 'Listed in the community.' : 'Chose not to be listed in the community.'}</p>
            </div>
          </div>
          <div className="actions">
            {open.hasAvatar && (
              <button className="btn btn-ghost" disabled={busy} onClick={() => moderate(open, { avatarHidden: !open.avatarHidden })}>
                {open.avatarHidden ? 'Show picture' : 'Hide picture'}
              </button>
            )}
            {open.bio && (
              <button className="btn btn-ghost" disabled={busy} onClick={() => moderate(open, { bioHidden: !open.bioHidden })}>
                {open.bioHidden ? 'Show bio' : 'Hide bio'}
              </button>
            )}
            <button className="btn btn-ghost" onClick={() => onViewSubmissions(open)}>View submitted results</button>
          </div>
          <p className="hint">Hiding removes it from other members' view only. The member sees a notice in their settings. Journals are never visible here.</p>
        </section>
      )}
    </>
  )
}

function Submissions({ filter, onClear }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const query = filter ? `?user=${filter.id}` : ''
  useEffect(() => {
    setRows(null)
    api(`/admin/submissions${query}`).then((d) => setRows(d.submissions)).catch((e) => setError(e.message))
  }, [query])

  return (
    <>
      <div className="actions">
        <a className="btn btn-ghost" href={`/api/admin/submissions.csv${query}`} download>Download CSV</a>
        {filter && <button className="btn btn-ghost" onClick={onClear}>Showing {filter.username} only. Show everyone</button>}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Submitted</th><th>Member</th><th>Faction</th><th>Questions</th>{CODES.map(([c, n]) => <th key={c}>{n}</th>)}</tr></thead>
          <tbody>
            {rows?.map((r) => (
              <tr key={r.id}>
                <td>{fmtDate(r.submittedAt)}</td>
                <td><strong>{r.username}</strong></td>
                <td>{r.segmentName}</td>
                <td>{r.nAnswers}</td>
                {CODES.map(([c]) => <td key={c}>{r.scores[c] == null ? '-' : r.scores[c].toFixed(2)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows && rows.length === 0 && <p>No submitted results yet.</p>}
      <p className="hint">Scores run from 1 to 5: Ext extraversion, Neu neuroticism, Agr agreeableness, Con conscientiousness, Opn openness. The CSV has usernames only, no email addresses.</p>
    </>
  )
}

export default function Admin() {
  const [tab, setTab] = useState('overview')
  const [filter, setFilter] = useState(null)
  return (
    <main className="page wide">
      <header>
        <h2>Admin</h2>
        <p className="hint">Aggregates, submitted quiz results and profile moderation. Journal entries and photos are not visible to anyone but their author.</p>
      </header>
      <div className="tabs" role="group" aria-label="Admin sections">
        {[['overview', 'Overview'], ['users', 'Members'], ['submissions', 'Submitted results']].map(([id, label]) => (
          <button key={id} className="tab" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {tab === 'overview' && <Overview />}
      {tab === 'users' && <Users onViewSubmissions={(u) => { setFilter({ id: u.id, username: u.username }); setTab('submissions') }} />}
      {tab === 'submissions' && <Submissions filter={filter} onClear={() => setFilter(null)} />}
    </main>
  )
}
