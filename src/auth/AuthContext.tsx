import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface User {
  id: string
  email: string
  name: string
  role: 'admin' | 'manager' | 'security' | 'host' | 'viewer'
  org_id: string
  org_name?: string
  avatar_initials?: string
}

interface AuthContextValue {
  user: User | null
  token: string | null
  login: (email: string, password: string, orgId: string) => Promise<void>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

function decodeJwt(token: string): Record<string, unknown> {
  try {
    const payload = token.split('.')[1]
    return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return {}
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('vcm_token'))
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('vcm_token')
    if (stored) {
      const claims = decodeJwt(stored) as Record<string, string>
      setUser({
        id: claims.user_id || claims.sub || '',
        email: claims.email || '',
        name: claims.name || claims.email || 'User',
        role: (claims.role as User['role']) || 'viewer',
        org_id: claims.org_id || '',
        org_name: claims.org_name,
        avatar_initials: (claims.name || claims.email || 'U').slice(0, 2).toUpperCase(),
      })
      setToken(stored)
    } else {
      // Demo mode: auto-login
      const demoUser: User = {
        id: 'demo-user-1',
        email: 'admin@vcm.local',
        name: 'Jordan Smith',
        role: 'admin',
        org_id: '00000000-0000-0000-0000-000000000001',
        org_name: 'Transport for NSW',
        avatar_initials: 'JS',
      }
      setUser(demoUser)
      setToken('demo')
    }
    setIsLoading(false)
  }, [])

  async function login(email: string, password: string, orgId: string) {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, org_id: orgId }),
    })
    if (!res.ok) throw new Error('Invalid credentials')
    const data = await res.json()
    const { token: t } = data
    localStorage.setItem('vcm_token', t)
    const claims = decodeJwt(t) as Record<string, string>
    setToken(t)
    setUser({
      id: claims.user_id || claims.sub || '',
      email: claims.email || email,
      name: claims.name || email,
      role: (claims.role as User['role']) || 'viewer',
      org_id: claims.org_id || orgId,
      org_name: claims.org_name,
      avatar_initials: (claims.name || email).slice(0, 2).toUpperCase(),
    })
  }

  function logout() {
    localStorage.removeItem('vcm_token')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
