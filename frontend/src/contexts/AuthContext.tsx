import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react'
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
  const tokenRefreshTimerRef = useRef<NodeJS.Timeout | null>(null)
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null)
  
  // Inactivity timeout: 5 minutes (300000 ms) - can be adjusted between 2-5 minutes
  const INACTIVITY_TIMEOUT = 5 * 60 * 1000 // 5 minutes in milliseconds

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
    // Cleanup timers on unmount
    return () => {
      if (tokenRefreshTimerRef.current) {
        clearTimeout(tokenRefreshTimerRef.current)
        tokenRefreshTimerRef.current = null
      }
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current)
        inactivityTimerRef.current = null
      }
    }
  }, [])

  // Create a stable logout function using useCallback
  const performLogout = useCallback(() => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    apiService.logout()
    
    // Clear token refresh timer
    if (tokenRefreshTimerRef.current) {
      clearTimeout(tokenRefreshTimerRef.current)
      tokenRefreshTimerRef.current = null
    }
    
    // Clear inactivity timer
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current)
      inactivityTimerRef.current = null
    }
  }, [])

  // Function to reset inactivity timer (using useCallback to avoid stale closures)
  const resetInactivityTimer = useCallback(() => {
    // Clear existing timer
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current)
      inactivityTimerRef.current = null
    }

    // Only set timer if user is authenticated
    const currentUser = user
    const currentToken = token
    
    if (currentUser && currentToken) {
      const timer = setTimeout(() => {
        console.log('User inactive for 5 minutes, logging out')
        performLogout()
      }, INACTIVITY_TIMEOUT)
      
      inactivityTimerRef.current = timer
    }
  }, [user, token, performLogout])

  // Set up activity listeners when user is authenticated
  useEffect(() => {
    if (!user || !token) {
      // Clear inactivity timer if user is not authenticated
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current)
        inactivityTimerRef.current = null
      }
      return
    }

    // Reset timer on initial mount
    resetInactivityTimer()

    // List of events that indicate user activity
    const activityEvents = [
      'mousedown',
      'mousemove',
      'keypress',
      'scroll',
      'touchstart',
      'click',
      'keydown'
    ]

    // Throttle function to prevent too many timer resets
    let throttleTimer: NodeJS.Timeout | null = null
    const handleActivity = () => {
      if (throttleTimer) {
        return
      }
      
      throttleTimer = setTimeout(() => {
        resetInactivityTimer()
        throttleTimer = null
      }, 1000) // Throttle to once per second
    }

    // Add event listeners
    activityEvents.forEach(event => {
      window.addEventListener(event, handleActivity, true)
    })

    // Also listen for visibility change (tab focus)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        resetInactivityTimer()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    // Cleanup function
    return () => {
      activityEvents.forEach(event => {
        window.removeEventListener(event, handleActivity, true)
      })
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (throttleTimer) {
        clearTimeout(throttleTimer)
      }
    }
  }, [user, token, resetInactivityTimer])

  // Function to set up token expiration check (separate from inactivity timer)
  // This handles actual token expiration from the backend
  const setupTokenRefresh = useCallback((token: string) => {
    try {
      const tokenPayload = JSON.parse(atob(token.split('.')[1]))
      const expirationTime = tokenPayload.exp * 1000 // Convert to milliseconds
      const currentTime = Date.now()
      const timeUntilExpiry = expirationTime - currentTime
      
      // Set timer to check token expiration (only if token expires before inactivity timeout)
      // The inactivity timer will handle most logout cases, this is a fallback
      if (tokenRefreshTimerRef.current) {
        clearTimeout(tokenRefreshTimerRef.current)
      }
      
      // Only set timer if token will expire (and it's a reasonable time)
      if (timeUntilExpiry > 0 && timeUntilExpiry < INACTIVITY_TIMEOUT * 2) {
        const timer = setTimeout(() => {
          console.log('Token expired, logging out')
          performLogout()
        }, timeUntilExpiry)
        
        tokenRefreshTimerRef.current = timer
      }
    } catch (error) {
      console.error('Error setting up token refresh:', error)
    }
  }, [performLogout])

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

  const logout = performLogout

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
