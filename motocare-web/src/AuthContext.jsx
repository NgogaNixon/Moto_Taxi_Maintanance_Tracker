import { createContext, useContext, useEffect, useState } from 'react'
import { api, clearCache } from './api.js'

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

  async function login(email, password, code) {
    const result = await api('/api/auth/login', 'POST', {
      email,
      password,
      code: code || null,
    })
      if (result.ok && !result.data.mfaRequired) {
          clearCache()
          setUser(result.data)
      }
    return result
  }

  async function logout() {
    await api('/api/auth/logout', 'POST')
    clearCache()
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