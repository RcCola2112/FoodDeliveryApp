import api from '@/services/api'
import * as SecureStore from 'expo-secure-store'
import React, { createContext, ReactNode, useEffect, useState } from 'react'

type AuthContextType = {
  token: string | null
  user: any | null
  signIn: (token: string, user?: any) => Promise<void>
  signOut: () => Promise<void>
  initializing: boolean
}

export const AuthContext = createContext<AuthContextType>({
  token: null,
  user: null,
  signIn: async () => {},
  signOut: async () => {},
  initializing: true,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null)
  const [user, setUser] = useState<any | null>(null)
  const [initializing, setInitializing] = useState(true)

  useEffect(() => {
    ;(async () => {
      try {
        const t = await SecureStore.getItemAsync('token')
        const u = await SecureStore.getItemAsync('user')
        if (t) {
          setToken(t)
          api.defaults.headers.common['Authorization'] = `Bearer ${t}`
        }
        if (u) setUser(JSON.parse(u))
      } catch (e) {
        // ignore
      } finally {
        setInitializing(false)
      }
    })()
  }, [])

  const signIn = async (t: string, u?: any) => {
    setToken(t)
    if (u) setUser(u)
    api.defaults.headers.common['Authorization'] = `Bearer ${t}`
    try {
      await SecureStore.setItemAsync('token', t)
      if (u) await SecureStore.setItemAsync('user', JSON.stringify(u))
    } catch (e) {
      // ignore
    }
  }

  const signOut = async () => {
    setToken(null)
    setUser(null)
    delete api.defaults.headers.common['Authorization']
    try {
      await SecureStore.deleteItemAsync('token')
      await SecureStore.deleteItemAsync('user')
    } catch (e) {}
  }

  return (
    <AuthContext.Provider value={{ token, user, signIn, signOut, initializing }}>
      {children}
    </AuthContext.Provider>
  )
}
