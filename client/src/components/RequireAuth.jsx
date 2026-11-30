import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'

export default function RequireAuth({ role, children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <main className="placeholder" aria-busy="true"><p>Loading</p></main>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) return <Navigate to="/journal" replace />
  return children
}
