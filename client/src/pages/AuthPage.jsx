import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup'
  const { user, login, signup } = useAuth()
  const from = useLocation().state?.from || '/journal'
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={from} replace />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isSignup) await signup(form)
      else await login(form.email, form.password)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card glass">
        <h2>{isSignup ? 'Create your account' : 'Welcome back'}</h2>
        <p>{isSignup ? 'Your journal and your results stay private to you.' : 'Sign in to continue your journal.'}</p>
        <form className="auth-form" onSubmit={submit} noValidate>
          {isSignup && (
            <label className="field">
              Username
              <input value={form.username} onChange={set('username')} autoComplete="username" required minLength={3} maxLength={24} />
              <span className="hint">3 to 24 characters: letters, numbers, underscores.</span>
            </label>
          )}
          <label className="field">
            Email
            <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
          </label>
          <label className="field">
            Password
            <input type="password" value={form.password} onChange={set('password')} autoComplete={isSignup ? 'new-password' : 'current-password'} required minLength={8} />
            {isSignup && <span className="hint">At least 8 characters.</span>}
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Please wait' : isSignup ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="auth-switch">
          {isSignup ? 'Already have an account? ' : 'New to Nura? '}
          <Link to={isSignup ? '/login' : '/signup'} state={{ from }}>{isSignup ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </section>
    </main>
  )
}
