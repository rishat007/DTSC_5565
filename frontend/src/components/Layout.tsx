import React, { useState, useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Sidebar } from '@/components/Sidebar'
import { Header } from '@/components/Header'
import { NavItem } from '@/types'

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  // Define navigation based on user role
  const getNavigationForRole = (): NavItem[] => {
    const baseNavigation: NavItem[] = [
      { name: 'Profile', href: '/profile', icon: 'User' },
    ]

    if (!user?.role?.role_name) {
      return baseNavigation
    }

    switch (user.role.role_name) {
      case 'Admin':
        return [
          { name: 'Dashboard', href: '/dashboard', icon: 'LayoutDashboard' },
          { name: 'Users', href: '/users', icon: 'Users' },
          { name: 'Classes', href: '/classes', icon: 'BookOpen' },
          { name: 'Students', href: '/students', icon: 'GraduationCap' },
          { name: 'Toxic Texts', href: '/toxic-texts', icon: 'ShieldAlert' },
          { name: 'Approvals', href: '/approvals', icon: 'CheckCircle' },
          ...baseNavigation
        ]
      
      case 'Teacher':
        return [
          { name: 'My Dashboard', href: '/teacher-dashboard', icon: 'LayoutDashboard' },
          { name: 'My Classes', href: '/classes', icon: 'BookOpen' },
          { name: 'My Students', href: '/students', icon: 'GraduationCap' },
          { name: 'Toxic Texts', href: '/toxic-texts', icon: 'ShieldAlert' },
          ...baseNavigation
        ]
      
      case 'Parent':
        return [
          { name: 'My Dashboard', href: '/parent-dashboard', icon: 'LayoutDashboard' },
          { name: 'My Children', href: '/students', icon: 'GraduationCap' },
          { name: 'Toxic Texts', href: '/toxic-texts', icon: 'ShieldAlert' },
          ...baseNavigation
        ]
      
      case 'Student':
        return [
          { name: 'My Profile', href: '/profile', icon: 'User' },
        ]
      
      default:
        return baseNavigation
    }
  }

  const navigation = getNavigationForRole()

  // Redirect to appropriate dashboard based on role
  useEffect(() => {
    if (user?.role?.role_name && location.pathname === '/dashboard') {
      switch (user.role.role_name) {
        case 'Teacher':
          navigate('/teacher-dashboard', { replace: true })
          break
        case 'Parent':
          navigate('/parent-dashboard', { replace: true })
          break
        case 'Student':
          navigate('/profile', { replace: true })
          break
        // Admin stays on /dashboard
      }
    }
  }, [user, location.pathname, navigate])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar
        navigation={navigation}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Header */}
        <Header
          setSidebarOpen={setSidebarOpen}
          currentPath={location.pathname}
        />

        {/* Page content */}
        <main className="py-6">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
