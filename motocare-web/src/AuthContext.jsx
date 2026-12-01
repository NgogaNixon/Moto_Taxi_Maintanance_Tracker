import { createContext, useContext, useEffect, useState } from 'react'
import { api } from './api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api('/api/auth/me').then((result) => {
      if (result.ok) {
        setUser(result.data)
      }
      setLoading(false)
    })
  }, [])

  async function login(email, password) {
    const result = await api('/api/auth/login', 'POST', { email, password })
    if (result.ok) {
      setUser(result.data)
    }
    return result
  }

  async function logout() {
    await api('/api/auth/logout', 'POST')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}