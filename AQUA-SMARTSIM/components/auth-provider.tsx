"use client"

import { createContext, useContext, useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"

interface AuthContextType {
  user: { username: string } | null
  login: (username: string, token: string) => void
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  login: () => {},
  logout: () => {},
  isLoading: true,
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<{ username: string } | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  // 1. Initialize Auth State from LocalStorage
  useEffect(() => {
    const initializeAuth = () => {
      try {
        const token = localStorage.getItem("access_token")
        const username = localStorage.getItem("username")
        
        if (token && username) {
          setUser({ username })
        }
      } catch (error) {
        console.error("Auth initialization error:", error)
      } finally {
        setIsLoading(false)
      }
    }

    initializeAuth()
  }, [])

  // 2. Route Protection Logic
  useEffect(() => {
    // If still loading, do nothing
    if (isLoading) return

    const publicRoutes = ["/login", "/signup", "/"]
    const isPublicRoute = publicRoutes.includes(pathname)
    
    // Direct storage check is safer than state for redirects to avoid race conditions
    const token = localStorage.getItem("access_token") 

    // Case 1: User is NOT logged in (no token found) trying to access Private Route
    if (!token && !isPublicRoute) {
      router.push("/login")
    }
    
    // Case 2: User IS logged in (has token) trying to access Login/Signup
    if (token && (pathname === "/login" || pathname === "/signup")) {
      router.push("/dashboard")
    }

    // Case 3: State lost (e.g. hard refresh) but token exists -> Restore State
    if (token && !user) {
       const username = localStorage.getItem("username")
       if (username) setUser({ username })
    }

  }, [user, isLoading, pathname, router])

  // 3. Login Action
  const login = (username: string, token: string) => {
    localStorage.setItem("access_token", token)
    localStorage.setItem("username", username)
    setUser({ username })
    // The useEffect above or the LoginPage logic will handle navigation
  }

  // 4. Logout Action
  const logout = () => {
    localStorage.removeItem("access_token")
    localStorage.removeItem("username")
    setUser(null)
    router.push("/login")
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)