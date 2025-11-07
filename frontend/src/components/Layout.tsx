import { useState, useEffect } from 'react'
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

  // Debug: log the location pathname
  useEffect(() => {
    console.log('Layout - location.pathname:', location.pathname)
  }, [location.pathname])

  // Ensure sidebar is closed on desktop and when navigating
  useEffect(() => {
    // Close sidebar on route change
    setSidebarOpen(false)
    
    // Close sidebar on window resize if it's desktop size
    const handleResize = () => {
      if (window.innerWidth >= 1024) { // lg breakpoint
        setSidebarOpen(false)
      }
    }
    
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [location.pathname])

  // Define navigation based on user role
  const getNavigationForRole = (): NavItem[] => {
    const baseNavigation: NavItem[] = [
      { name: 'Profile', href: '/profile', icon: 'User' },
    ]

    if (!user?.role?.role_name) {
      return baseNavigation
    }

    switch (user.role.role_name) {
      case 'Super Admin':
        // Super Admin: Full access to all schools, users, classes, students
        return [
          { name: 'Dashboard', href: '/dashboard', icon: 'LayoutDashboard' },
          { name: 'Schools', href: '/schools', icon: 'Building2' },
          { name: 'Users', href: '/users', icon: 'Users' },
          { name: 'Classes', href: '/classes', icon: 'BookOpen' },
          { name: 'Students', href: '/students', icon: 'GraduationCap' },
          { name: 'Toxic Texts', href: '/toxic-texts', icon: 'ShieldAlert' },
          { name: 'Approvals', href: '/approvals', icon: 'CheckCircle' },
          ...baseNavigation
        ]
      
      case 'Admin':
        // School Admin: Access to their school's users, classes, students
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
        // Admin and Super Admin stay on /dashboard
      }
    }
  }, [user, location.pathname, navigate])

  return (
    <div className="min-h-screen bg-gray-50" style={{ backgroundColor: '#f9fafb', position: 'relative', zIndex: 0 }}>
      {/* Sidebar */}
      <Sidebar
        navigation={navigation}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* Main content */}
      <div className="lg:pl-64" style={{ position: 'relative', zIndex: 1, width: '100%', overflow: 'visible', overflowX: 'visible' }}>
        {/* Header */}
        <div style={{ position: 'relative', width: '100%', overflow: 'visible' }}>
          <Header
            setSidebarOpen={setSidebarOpen}
          />
        </div>

        {/* Page content */}
        <main className="py-6" style={{ position: 'relative', zIndex: 1 }}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
