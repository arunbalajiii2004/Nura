import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Avatar } from '../components/Members'

const MAX_BYTES = 2 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export default function Settings() {
  const [profile, setProfile] = useState(null)
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [listed, setListed] = useState(true)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [password, setPassword] = useState('')
  const [sure, setSure] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  function apply(p) {
    setProfile(p)
    setUsername(p.username)
    setBio(p.bio)
    setListed(p.listed)
  }

  useEffect(() => {
    api('/profile').then((d) => apply(d.profile)).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    if (!file) { setPreview(null); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function pick(e) {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    if (!TYPES.includes(f.type)) return setError('Use a JPEG, PNG, WebP or GIF image.')
    if (f.size > MAX_BYTES) return setError('Profile pictures must be 2 MB or smaller.')
    setError('')
    setFile(f)
    setRemoveImage(false)
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    setDone(false)
    setBusy(true)
    try {
      const form = new FormData()
      form.append('username', username)
      form.append('bio', bio)
      form.append('listed', String(listed))
      if (file) form.append('image', file)
      if (removeImage) form.append('removeImage', '1')
      const d = await api('/profile', { method: 'PUT', body: form })
      apply(d.profile)
      setFile(null)
      setRemoveImage(false)
      setDone(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function deleteAccount(e) {
    e.preventDefault()
    setDeleteError('')
    setDeleting(true)
    try {
      await api('/account', { method: 'DELETE', body: { password } })
      await logout()
      navigate('/', { replace: true })
    } catch (err) {
      setDeleteError(err.message)
      setDeleting(false)
    }
  }

  if (!profile) return <main className="page" aria-busy="true"><p className={error ? 'form-error' : ''}>{error || 'Loading'}</p></main>

  const hasPicture = preview || (profile.hasAvatar && !removeImage)

  return (
    <main className="page narrow-page">
      <header>
        <h2>Settings</h2>
        <p className="hint">Signed in as {profile.email}</p>
      </header>

      <form className="card editor" onSubmit={save}>
        <h3>Your profile</h3>
        <p className="hint">Other members see your username, picture, bio and faction. They never see your scores, quiz history or journal.</p>

        <div className="profile-head">
          {preview ? (
            <span className="avatar" style={{ width: 80, height: 80 }}><img src={preview} alt="New profile picture" /></span>
          ) : (
            <Avatar username={profile.username} show={profile.hasAvatar && !removeImage} version={profile.version} size={80} />
          )}
          <div className="actions">
            <label className="btn btn-ghost">
              {hasPicture ? 'Change picture' : 'Add a picture'}
              <input type="file" accept={TYPES.join(',')} onChange={pick} hidden />
            </label>
            {hasPicture && <button type="button" className="btn btn-ghost" onClick={() => { setFile(null); setRemoveImage(true) }}>Remove</button>}
          </div>
        </div>
        {profile.avatarHidden && <p className="notice">An admin has hidden your picture from other members. You can upload a different one.</p>}

        <label className="field">
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} minLength={3} maxLength={24} autoComplete="username" required />
          <span className="hint">3 to 24 characters: letters, numbers, underscores.</span>
        </label>

        <label className="field">
          Bio
          <textarea className="paper short" value={bio} onChange={(e) => setBio(e.target.value)} rows={4} maxLength={280} />
          <span className="hint">{bio.length} / 280</span>
        </label>
        {profile.bioHidden && <p className="notice">An admin has hidden your bio from other members. Edit it and save to change it.</p>}

        <label className="check">
          <input type="checkbox" checked={listed} onChange={(e) => setListed(e.target.checked)} />
          <span>Show me in the community<br /><span className="hint">When this is off, nobody else can find or open your profile, and you do not appear on faction pages.</span></span>
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}
        {done && <p className="hint" role="status">Saved.</p>}
        <div className="actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving' : 'Save changes'}</button></div>
      </form>

      <section className="card">
        <h3>Your data</h3>
        <p>Download everything Nura holds about you: your profile, quiz attempts and results, journal entries and photos.</p>
        <div className="actions"><a className="btn btn-ghost" href="/api/account/export" download>Download my data</a></div>
      </section>

      {user?.role !== 'admin' && (
        <section className="card">
          <h3>Delete account</h3>
          <p>This permanently deletes your profile, journal entries and photos, quiz attempts and submitted results. It cannot be undone.</p>
          {!confirming ? (
            <div className="actions"><button className="btn btn-ghost btn-danger" onClick={() => setConfirming(true)}>Delete my account</button></div>
          ) : (
            <form className="editor" onSubmit={deleteAccount}>
              <label className="field">
                Enter your password to confirm
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
              </label>
              <label className="check">
                <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
                <span>I understand this cannot be undone.</span>
              </label>
              {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
              <div className="actions">
                <button className="btn btn-primary btn-danger solid" disabled={!sure || !password || deleting}>{deleting ? 'Deleting' : 'Delete everything'}</button>
                <button type="button" className="btn btn-ghost" onClick={() => { setConfirming(false); setPassword(''); setSure(false); setDeleteError('') }}>Cancel</button>
              </div>
            </form>
          )}
        </section>
      )}
    </main>
  )
}
