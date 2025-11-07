import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { User, LoginRequest } from '@/types'
import { apiService } from '@/services/api'

interface AuthContextType {
  user: User | null
  token: string | null
  login: (credentials: LoginRequest) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
  isLoading: boolean
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [tokenRefreshTimer, setTokenRefreshTimer] = useState<NodeJS.Timeout | null>(null)

  useEffect(() => {
    // Set a timeout to prevent loading state from being stuck
    const loadingTimeout = setTimeout(() => {
      console.warn('Loading timeout reached, setting isLoading to false')
      setIsLoading(false)
    }, 5000) // 5 second timeout

    // Check for existing token and user data
    const storedToken = localStorage.getItem('token')
    const storedUser = localStorage.getItem('user')

    if (storedToken && storedUser) {
      try {
        // Check if token is expired
        const tokenPayload = JSON.parse(atob(storedToken.split('.')[1]))
        const currentTime = Math.floor(Date.now() / 1000)
        
        if (tokenPayload.exp && tokenPayload.exp < currentTime) {
          // Token is expired, clear storage
          console.log('Token expired, logging out')
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          clearTimeout(loadingTimeout)
          setIsLoading(false)
        } else {
          // Token is valid, set token and user from storage
          setToken(storedToken)
          const parsedUser = JSON.parse(storedUser)
          setUser(parsedUser)
          
          // Refresh user data from database to ensure we have latest profile picture
          // This ensures profile picture persists after login
          if (parsedUser?.user_id) {
            apiService.getUser(parsedUser.user_id)
              .then((freshUser) => {
                setUser(freshUser)
                localStorage.setItem('user', JSON.stringify(freshUser))
              })
              .catch((error) => {
                console.error('Error refreshing user data on mount:', error)
                // Continue with stored user data if refresh fails
              })
              .finally(() => {
                clearTimeout(loadingTimeout)
                setIsLoading(false)
              })
          } else {
            clearTimeout(loadingTimeout)
            setIsLoading(false)
          }
        }
      } catch (error) {
        console.error('Error parsing stored user data or token:', error)
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        clearTimeout(loadingTimeout)
        setIsLoading(false)
      }
    } else {
      clearTimeout(loadingTimeout)
      setIsLoading(false)
    }

    return () => {
      clearTimeout(loadingTimeout)
    }
  }, [])

  useEffect(() => {
    // Cleanup timer on unmount
    return () => {
      if (tokenRefreshTimer) {
        clearTimeout(tokenRefreshTimer)
      }
    }
  }, [tokenRefreshTimer])

  // Function to set up token refresh timer
  const setupTokenRefresh = (token: string) => {
    try {
      const tokenPayload = JSON.parse(atob(token.split('.')[1]))
      const expirationTime = tokenPayload.exp * 1000 // Convert to milliseconds
      const currentTime = Date.now()
      const timeUntilExpiry = expirationTime - currentTime
      
      // Set timer to refresh 1 minute before expiry
      const refreshTime = Math.max(timeUntilExpiry - 60000, 0)
      
      if (tokenRefreshTimer) {
        clearTimeout(tokenRefreshTimer)
      }
      
      const timer = setTimeout(() => {
        console.log('Token is about to expire, logging out')
        logout()
      }, refreshTime)
      
      setTokenRefreshTimer(timer)
    } catch (error) {
      console.error('Error setting up token refresh:', error)
    }
  }

  const login = async (credentials: LoginRequest) => {
    try {
      const response = await apiService.login(credentials)
      
      setToken(response.access_token)
      setUser(response.user)
      
      localStorage.setItem('token', response.access_token)
      localStorage.setItem('user', JSON.stringify(response.user))
      
      // Set up token refresh timer
      setupTokenRefresh(response.access_token)
    } catch (error) {
      throw error
    }
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    apiService.logout()
    
    // Clear token refresh timer
    if (tokenRefreshTimer) {
      clearTimeout(tokenRefreshTimer)
      setTokenRefreshTimer(null)
    }
  }

  const refreshUser = async () => {
    if (!user?.user_id) return
    
    try {
      const updatedUser = await apiService.getUser(user.user_id)
      setUser(updatedUser)
      localStorage.setItem('user', JSON.stringify(updatedUser))
    } catch (error) {
      console.error('Error refreshing user data:', error)
    }
  }

  const isAuthenticated = !!user && !!token

  const value: AuthContextType = {
    user,
    token,
    login,
    logout,
    refreshUser,
    isLoading,
    isAuthenticated,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
