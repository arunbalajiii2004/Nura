import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { FactionChip, MemberCard } from '../components/Members'

export default function FactionPage() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setData(null)
    api(`/community/factions/${id}`).then(setData).catch((e) => setError(e.message))
  }, [id])

  if (!data) return <main className="page" aria-busy="true"><p className={error ? 'form-error' : ''}>{error || 'Loading'}</p></main>
  const { faction, members, mine } = data

  return (
    <main className="page">
      <Link to="/community" className="hint">Back to community</Link>
      <header>
        <FactionChip id={faction.id} name={faction.name} />
        <h2>{faction.name}</h2>
        <p>{faction.description}</p>
        {mine && <p className="hint">This is your faction.</p>}
      </header>
      <section>
        <h3>{members.length} {members.length === 1 ? 'member' : 'members'}</h3>
        {members.length === 0 && <p>Nobody has joined this faction yet.</p>}
        <div className="grid members-grid">
          {members.map((m) => <MemberCard key={m.username} m={m} />)}
        </div>
      </section>
    </main>
  )
}
