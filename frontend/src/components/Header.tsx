import React, { Fragment } from 'react'
import { Menu, Transition } from '@headlessui/react'
import { Bars3Icon } from '@heroicons/react/24/outline'
import { ChevronDownIcon } from '@heroicons/react/20/solid'
import { useAuth } from '@/contexts/AuthContext'
import { cn, generateInitials } from '@/utils'
import { NotificationDropdown } from './NotificationDropdown'

interface HeaderProps {
  setSidebarOpen: (open: boolean) => void
  currentPath: string
}

export function Header({ setSidebarOpen, currentPath }: HeaderProps) {
  const { user, logout } = useAuth()

  const getPageTitle = (path: string) => {
    const pathMap: Record<string, string> = {
      '/dashboard': 'Dashboard',
      '/users': 'User Management',
      '/classes': 'Class Management',
      '/students': 'Student Management',
      '/toxic-texts': 'Toxic Text Monitoring',
      '/approvals': 'Approval Requests',
      '/profile': 'Profile',
    }
    return pathMap[path] || 'SafeText Guardian'
  }

  return (
    <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b-2 border-green-400 bg-gradient-to-r from-blue-200 via-green-200 to-emerald-200 px-4 shadow-lg sm:gap-x-6 sm:px-6 lg:px-8">
      <button
        type="button"
        className="-m-2.5 p-2.5 text-gray-700 hover:text-blue-600 transition-colors duration-200 lg:hidden"
        onClick={() => setSidebarOpen(true)}
      >
        <span className="sr-only">Open sidebar</span>
        <Bars3Icon className="h-6 w-6" aria-hidden="true" />
      </button>

      {/* Separator */}
      <div className="h-6 w-px bg-gradient-to-b from-blue-300 via-green-300 to-emerald-300 lg:hidden" aria-hidden="true" />

      <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
        <div className="flex flex-1 items-center">
          <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 via-green-600 to-emerald-600 bg-clip-text text-transparent">
            {getPageTitle(currentPath)}
          </h1>
        </div>
        
        <div className="flex items-center gap-x-4 lg:gap-x-6">
          {/* Notifications */}
          <NotificationDropdown />

          {/* Separator */}
          <div className="hidden lg:block lg:h-6 lg:w-px lg:bg-gradient-to-b lg:from-blue-300 lg:via-green-300 lg:to-emerald-300" aria-hidden="true" />

          {/* Profile dropdown */}
          <Menu as="div" className="relative">
            <Menu.Button className="-m-1.5 flex items-center p-1.5 hover:bg-gradient-to-r hover:from-blue-100 hover:via-green-100 hover:to-emerald-100 rounded-lg transition-all duration-200 hover:scale-105">
              <span className="sr-only">Open user menu</span>
              {user?.profile_picture ? (
                <div className="relative">
                  <img 
                    src={`http://localhost:8001/${user.profile_picture}`}
                    alt="Profile"
                    className="h-8 w-8 rounded-full object-cover border-2 border-white shadow-md ring-2 ring-green-300"
                  />
                  <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-400 to-green-400 opacity-0 hover:opacity-20 transition-opacity"></div>
                </div>
              ) : (
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 via-green-500 to-emerald-500 flex items-center justify-center shadow-md ring-2 ring-green-300">
                  <span className="text-sm font-medium text-white">
                    {user ? generateInitials(user.username) : 'U'}
                  </span>
                </div>
              )}
              <span className="hidden lg:flex lg:items-center">
                <span className="ml-4 text-sm font-semibold leading-6 bg-gradient-to-r from-blue-600 via-green-600 to-emerald-600 bg-clip-text text-transparent" aria-hidden="true">
                  {user?.username}
                </span>
                <ChevronDownIcon className="ml-2 h-5 w-5 text-gray-400 group-hover:text-green-600 transition-colors" aria-hidden="true" />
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
        </div>
      </div>
    </div>
  )
}
