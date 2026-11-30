import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { FactionChip, MemberCard } from '../components/Members'

export default function Community() {
  const [factions, setFactions] = useState(null)
  const [me, setMe] = useState(null)
  const [members, setMembers] = useState(null)
  const [q, setQ] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api('/community/factions').then((d) => { setFactions(d.factions); setMe(d.me) }).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    const t = setTimeout(() => {
      api(`/community/members?q=${encodeURIComponent(q)}`).then((d) => setMembers(d.members)).catch((e) => setError(e.message))
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  return (
    <main className="page">
      <header>
        <h2>Community</h2>
        <p>
          Members are grouped into factions by the quiz result they chose to submit. You can look at profiles and faction pages. There are no messages.
        </p>
      </header>

      {factions && me === null && (
        <div className="notice">
          You are not in a faction yet. <Link to="/quiz">Take the quiz</Link> and submit a result to join one.
        </div>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}

      <section>
        <h3>Factions</h3>
        <div className="grid">
          {factions?.map((f) => (
            <Link key={f.id} to={`/community/factions/${f.id}`} className="faction-card">
              <FactionChip id={f.id} name={f.name} />
              <p>{f.description}</p>
              <span className="hint">{f.members} {f.members === 1 ? 'member' : 'members'}{me === f.id ? ' · your faction' : ''}</span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h3>Members</h3>
        <label className="field">
          <span className="sr-only">Search members</span>
          <input type="search" placeholder="Search by username" value={q} onChange={(e) => setQ(e.target.value)} maxLength={24} />
        </label>
        {members && members.length === 0 && <p>No members found.</p>}
        <div className="grid members-grid">
          {members?.map((m) => <MemberCard key={m.username} m={m} />)}
        </div>
      </section>
    </main>
  )
}
