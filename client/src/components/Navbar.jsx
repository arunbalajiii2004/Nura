import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'

const Sun = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
)
const Moon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
)
const Menu = ({ open }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}
  </svg>
)

export default function Navbar({ theme, onToggle }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const signOut = async () => { close(); await logout(); navigate('/') }

  return (
    <header className="nav-wrap">
      <nav className={'nav glass' + (user ? ' wide' : '')} aria-label="Main">
        <Link to="/" className="brand" onClick={close}>Nura</Link>
        <div className={'nav-links' + (open ? ' open' : '')}>
          {user ? (
            <>
              <NavLink to="/journal" onClick={close}>Journal</NavLink>
              <NavLink to="/quiz" onClick={close}>Quiz</NavLink>
              <NavLink to="/insights" onClick={close}>Insights</NavLink>
              <NavLink to="/community" onClick={close}>Community</NavLink>
              <NavLink to="/settings" onClick={close}>Settings</NavLink>
              {user.role === 'admin' && <NavLink to="/admin" onClick={close}>Admin</NavLink>}
              <button className="linklike" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <a href="/#how" onClick={close}>How it works</a>
              <a href="/#journal" onClick={close}>Journal</a>
              <Link to="/login" onClick={close}>Sign in</Link>
              <Link to="/signup" className="btn btn-primary btn-small" onClick={close}>Get started</Link>
            </>
          )}
        </div>
        <button className="icon-btn" onClick={onToggle} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
          {theme === 'dark' ? <Sun /> : <Moon />}
        </button>
        <button className="icon-btn menu-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu">
          <Menu open={open} />
        </button>
      </nav>
    </header>
  )
}
