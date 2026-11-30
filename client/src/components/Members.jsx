import { useState } from 'react'
import { Link } from 'react-router-dom'
import { COLORS } from './Charts'

export function Avatar({ username, show, version, size = 48 }) {
  const [failed, setFailed] = useState(false)
  const src = `/api/community/members/${encodeURIComponent(username)}/avatar${version ? `?v=${version}` : ''}`
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
      {show && !failed ? <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} /> : username.slice(0, 2).toUpperCase()}
    </span>
  )
}

export function FactionChip({ id, name }) {
  return (
    <span className="faction-chip">
      <i style={{ background: id == null ? 'var(--muted)' : COLORS[id % COLORS.length] }} />
      {name || 'No faction yet'}
    </span>
  )
}

export function MemberCard({ m }) {
  return (
    <Link to={`/community/u/${m.username}`} className="member">
      <Avatar username={m.username} show={m.hasAvatar} version={m.version} />
      <div>
        <strong>{m.username}</strong>
        <div><FactionChip id={m.factionId} name={m.factionName} /></div>
        {m.bio && <p>{m.bio}</p>}
      </div>
    </Link>
  )
}
