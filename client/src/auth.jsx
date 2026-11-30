import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      async login(email, password) {
        const d = await api('/auth/login', { method: 'POST', body: { email, password } })
        setUser(d.user)
      },
      async signup(fields) {
        const d = await api('/auth/signup', { method: 'POST', body: fields })
        setUser(d.user)
      },
      async logout() {
        try { await api('/auth/logout', { method: 'POST' }) } finally { setUser(null) }
      },
    }),
    [user, loading]
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
