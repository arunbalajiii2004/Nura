import { Link } from 'react-router-dom'

export default function Placeholder({ title }) {
  return (
    <main className="placeholder">
      <h2>{title}</h2>
      <p>This page is built in a later step.</p>
      <Link to="/" className="btn btn-ghost">Back to home</Link>
    </main>
  )
}
