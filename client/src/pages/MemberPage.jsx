import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import { Avatar } from '../components/Members'
import { COLORS } from '../components/Charts'

export default function MemberPage() {
  const { username } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setData(null)
    setError('')
    api(`/community/members/${encodeURIComponent(username)}`).then(setData).catch((e) => setError(e.message))
  }, [username])

  if (!data) {
    return (
      <main className="page" aria-busy={!error}>
        <p className={error ? 'form-error' : ''}>{error || 'Loading'}</p>
        {error && <Link to="/community" className="btn btn-ghost">Back to community</Link>}
      </main>
    )
  }
  const { member: m, self } = data

  return (
    <main className="page narrow-page">
      <Link to="/community" className="hint">Back to community</Link>
      <section className="card">
        <div className="profile-head">
          <Avatar username={m.username} show={m.hasAvatar} version={m.version} size={96} />
          <div>
            <h2>{m.username}</h2>
            {m.factionId != null ? (
              <Link to={`/community/factions/${m.factionId}`} className="faction-chip">
                <i style={{ background: COLORS[m.factionId % COLORS.length] }} />{m.factionName}
              </Link>
            ) : (
              <span className="hint">No faction yet</span>
            )}
          </div>
        </div>
        <p>{m.bio || 'No bio yet.'}</p>
        <p className="hint">Joined {new Date(m.joinedAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
        {self && <div className="actions"><Link to="/settings" className="btn btn-ghost">Edit profile</Link></div>}
      </section>
    </main>
  )
}
