import { Fragment, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { Menu, Transition } from '@headlessui/react'
import { Bars3Icon } from '@heroicons/react/24/outline'
import { ChevronDownIcon } from '@heroicons/react/20/solid'
import { useAuth } from '@/contexts/AuthContext'
import { cn, generateInitials } from '@/utils'
import { NotificationDropdown } from './NotificationDropdown'

interface HeaderProps {
  setSidebarOpen: (open: boolean) => void
}

export function Header({ setSidebarOpen }: HeaderProps) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const currentPath = location.pathname

  const pageTitle = useMemo(() => {
    // Normalize path - remove trailing slashes
    const normalizedPath = currentPath.endsWith('/') && currentPath !== '/' 
      ? currentPath.slice(0, -1) 
      : currentPath
    
    console.log('Header - currentPath:', currentPath, 'normalized:', normalizedPath)
    
    const pathMap: Record<string, string> = {
      '/dashboard': 'Dashboard',
      '/schools': 'Schools',
      '/users': 'Users',
      '/classes': 'Classes',
      '/students': 'Students',
      '/toxic-texts': 'Toxic Texts',
      '/approvals': 'Approvals',
      '/profile': 'Profile',
      '/teacher-dashboard': 'My Dashboard',
      '/parent-dashboard': 'My Dashboard',
    }
    
    // Try exact match first
    if (pathMap[normalizedPath]) {
      return pathMap[normalizedPath]
    }
    
    // Fallback: extract and capitalize the first segment
    const segments = normalizedPath.split('/').filter(Boolean)
    if (segments.length > 0) {
      const firstSegment = segments[0]
      // Handle special cases
      if (firstSegment === 'toxic-texts') return 'Toxic Texts'
      if (firstSegment === 'teacher-dashboard') return 'My Dashboard'
      if (firstSegment === 'parent-dashboard') return 'My Dashboard'
      // Capitalize first letter
      return firstSegment.charAt(0).toUpperCase() + firstSegment.slice(1)
    }
    
    return 'SafeText Guardian'
  }, [currentPath])

  return (
    <header 
      className="sticky top-0 z-40 flex h-16 shrink-0 items-center border-b-2 border-green-400 bg-gradient-to-r from-blue-200 via-green-200 to-emerald-200 shadow-lg w-full" 
      style={{ 
        width: '100%', 
        maxWidth: '100%', 
        overflow: 'visible', 
        position: 'sticky',
        paddingLeft: '16px',
        paddingRight: '16px'
      }}
    >
      <button
        type="button"
        className="-m-2.5 p-2.5 text-gray-700 hover:text-blue-600 transition-colors duration-200 lg:hidden flex-shrink-0"
        onClick={() => setSidebarOpen(true)}
      >
        <span className="sr-only">Open sidebar</span>
        <Bars3Icon className="h-6 w-6" aria-hidden="true" />
      </button>

      {/* Separator */}
      <div className="h-6 w-px bg-gradient-to-b from-blue-300 via-green-300 to-emerald-300 lg:hidden flex-shrink-0 ml-2" aria-hidden="true" />

      {/* Page Title */}
      <div className="flex-1 ml-4 min-w-0">
        <h1 key={currentPath} className="text-lg font-bold bg-gradient-to-r from-blue-600 via-green-600 to-emerald-600 bg-clip-text text-transparent truncate">
          {pageTitle}
        </h1>
        {/* Debug: Show current path - remove after confirming it works */}
        <div className="text-[10px] text-red-500 opacity-50" style={{ position: 'absolute', top: '2px', left: '4px' }}>
          {currentPath}
        </div>
      </div>
      
      {/* Right side - Direct children of header */}
      <div className="flex items-center gap-x-3 sm:gap-x-4 lg:gap-x-6 flex-shrink-0 ml-auto">
        {/* Notifications */}
        <div className="flex-shrink-0">
          <NotificationDropdown />
        </div>

        {/* Separator */}
        <div className="hidden lg:block lg:h-6 lg:w-px lg:bg-gradient-to-b lg:from-blue-300 lg:via-green-300 lg:to-emerald-300 flex-shrink-0" aria-hidden="true" />

        {/* Profile dropdown */}
        {user ? (
          <Menu as="div" className="relative flex-shrink-0 z-50">
            <Menu.Button className="-m-1.5 flex items-center p-1.5 hover:bg-gradient-to-r hover:from-blue-100 hover:via-green-100 hover:to-emerald-100 rounded-lg transition-all duration-200 hover:scale-105 relative">
              <span className="sr-only">Open user menu</span>
              {user?.profile_picture ? (
                <div className="relative">
                  <img 
                    src={(() => {
                      const path = user.profile_picture
                      if (path.startsWith('http')) return path
                      // Remove leading 'uploads/' if present since /api/uploads/ already includes it
                      const cleanPath = path.replace(/^uploads\//, '')
                      return `/api/uploads/${cleanPath}`
                    })()}
                    alt="Profile"
                    className="h-8 w-8 rounded-full object-cover border-2 border-white shadow-md ring-2 ring-green-300"
                    onError={(e) => {
                      // Fallback to initials if image fails to load
                      const target = e.target as HTMLImageElement
                      target.style.display = 'none'
                      const parent = target.parentElement
                      if (parent) {
                        const fallback = document.createElement('div')
                        fallback.className = 'h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 via-green-500 to-emerald-500 flex items-center justify-center shadow-md ring-2 ring-green-300'
                        const nameForInitials = user?.first_name && user?.last_name 
                          ? `${user.first_name} ${user.last_name}`.trim()
                          : user?.username || 'User'
                        const initials = user ? generateInitials(nameForInitials) : 'U'
                        fallback.innerHTML = `<span class="text-sm font-medium text-white">${initials}</span>`
                        parent.appendChild(fallback)
                      }
                    }}
                  />
                  <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-400 to-green-400 opacity-0 hover:opacity-20 transition-opacity"></div>
                </div>
              ) : (
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 via-green-500 to-emerald-500 flex items-center justify-center shadow-md ring-2 ring-green-300">
                  <span className="text-sm font-medium text-white">
                    {(() => {
                      if (user) {
                        const nameForInitials = user.first_name && user.last_name 
                          ? `${user.first_name} ${user.last_name}`.trim()
                          : user.username || 'User'
                        return generateInitials(nameForInitials)
                      }
                      return 'U'
                    })()}
                  </span>
                </div>
              )}
              <span className="hidden sm:flex sm:items-center sm:ml-2 lg:ml-4 sm:relative">
                <span className="flex flex-col items-start">
                  <span className="text-xs sm:text-sm font-semibold leading-tight uppercase bg-gradient-to-r from-blue-600 via-green-600 to-emerald-600 bg-clip-text text-transparent" aria-hidden="true">
                    {(() => {
                      if (user?.first_name || user?.last_name) {
                        const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim()
                        return fullName || user?.username || 'User'
                      }
                      return user?.username || 'User'
                    })()}
                  </span>
                  <span className="text-xs text-gray-600 leading-tight mt-0.5 hidden lg:block" aria-hidden="true">
                    {user?.role?.role_name || 'No Role'}
                  </span>
                </span>
                <ChevronDownIcon className="ml-1 sm:ml-2 h-4 w-4 sm:h-5 sm:w-5 text-gray-400 group-hover:text-green-600 transition-colors" aria-hidden="true" />
              </span>
            </Menu.Button>
            <Transition
              as={Fragment}
              enter="transition ease-out duration-100"
              enterFrom="transform opacity-0 scale-95"
              enterTo="transform opacity-100 scale-100"
              leave="transition ease-in duration-75"
              leaveFrom="transform opacity-100 scale-100"
              leaveTo="transform opacity-0 scale-95"
            >
              <Menu.Items className="absolute right-0 z-10 mt-2.5 w-32 origin-top-right rounded-lg bg-gradient-to-br from-blue-50 via-green-50 to-emerald-50 py-2 shadow-xl ring-2 ring-green-200/50 backdrop-blur-sm focus:outline-none">
                <Menu.Item>
                  {({ active }) => (
                    <a
                      href="/profile"
                      className={cn(
                        active ? 'bg-gradient-to-r from-blue-100 via-green-100 to-emerald-100 text-gray-900' : 'text-gray-700',
                        'block px-3 py-1 text-sm leading-6 transition-all duration-200 hover:scale-105'
                      )}
                    >
                      Your profile
                    </a>
                  )}
                </Menu.Item>
                <Menu.Item>
                  {({ active }) => (
                    <button
                      onClick={logout}
                      className={cn(
                        active ? 'bg-gradient-to-r from-red-100 to-rose-100 text-red-700' : 'text-gray-700',
                        'block w-full text-left px-3 py-1 text-sm leading-6 transition-all duration-200 hover:scale-105'
                      )}
                    >
                      Sign out
                    </button>
                  )}
                </Menu.Item>
              </Menu.Items>
            </Transition>
          </Menu>
        ) : (
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 via-green-500 to-emerald-500 flex items-center justify-center shadow-md ring-2 ring-green-300 flex-shrink-0">
            <span className="text-sm font-medium text-white">U</span>
          </div>
        )}
      </div>
    </header>
  )
}
