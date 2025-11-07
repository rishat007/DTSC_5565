import React, { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Dialog, Transition } from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  GraduationCap, 
  ShieldAlert, 
  CheckCircle, 
  User,
  Building2
} from 'lucide-react'
import { NavItem } from '@/types'
import { cn } from '@/utils'

const iconMap = {
  LayoutDashboard,
  Users,
  BookOpen,
  GraduationCap,
  ShieldAlert,
  CheckCircle,
  User,
  Building2,
}

// Color configuration for each nav item
const navItemColors: Record<string, { icon: string; bg: string; hover: string; active: string }> = {
  Dashboard: { icon: 'text-purple-500', bg: 'bg-gradient-to-r from-purple-50 to-blue-50', hover: 'hover:from-purple-100 hover:to-blue-100', active: 'from-purple-100 to-blue-100' },
  Schools: { icon: 'text-green-600', bg: 'bg-gradient-to-r from-green-50 to-emerald-50', hover: 'hover:from-green-100 hover:to-emerald-100', active: 'from-green-100 to-emerald-100' },
  Users: { icon: 'text-blue-500', bg: 'bg-gradient-to-r from-blue-50 to-cyan-50', hover: 'hover:from-blue-100 hover:to-cyan-100', active: 'from-blue-100 to-cyan-100' },
  Classes: { icon: 'text-green-500', bg: 'bg-gradient-to-r from-green-50 to-emerald-50', hover: 'hover:from-green-100 hover:to-emerald-100', active: 'from-green-100 to-emerald-100' },
  Students: { icon: 'text-orange-500', bg: 'bg-gradient-to-r from-orange-50 to-amber-50', hover: 'hover:from-orange-100 hover:to-amber-100', active: 'from-orange-100 to-amber-100' },
  'Toxic Texts': { icon: 'text-red-500', bg: 'bg-gradient-to-r from-red-50 to-rose-50', hover: 'hover:from-red-100 hover:to-rose-100', active: 'from-red-100 to-rose-100' },
  Approvals: { icon: 'text-indigo-500', bg: 'bg-gradient-to-r from-indigo-50 to-violet-50', hover: 'hover:from-indigo-100 hover:to-violet-100', active: 'from-indigo-100 to-violet-100' },
  Profile: { icon: 'text-teal-500', bg: 'bg-gradient-to-r from-teal-50 to-emerald-50', hover: 'hover:from-teal-100 hover:to-emerald-100', active: 'from-teal-100 to-emerald-100' },
}

interface SidebarProps {
  navigation: NavItem[]
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
}

export function Sidebar({ navigation, sidebarOpen, setSidebarOpen }: SidebarProps) {
  const location = useLocation()

  return (
    <>
      {/* Mobile sidebar */}
      <Transition.Root show={sidebarOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50 lg:hidden" onClose={() => setSidebarOpen(false)}>
          <Transition.Child
            as={Fragment}
            enter="transition-opacity ease-linear duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity ease-linear duration-300"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-gray-900/80" onClick={() => setSidebarOpen(false)} />
          </Transition.Child>

          <div className="fixed inset-0 flex">
            <Transition.Child
              as={Fragment}
              enter="transition ease-in-out duration-300 transform"
              enterFrom="-translate-x-full"
              enterTo="translate-x-0"
              leave="transition ease-in-out duration-300 transform"
              leaveFrom="translate-x-0"
              leaveTo="-translate-x-full"
            >
              <Dialog.Panel className="relative mr-16 flex w-full max-w-xs flex-1">
                <Transition.Child
                  as={Fragment}
                  enter="ease-in-out duration-300"
                  enterFrom="opacity-0"
                  enterTo="opacity-100"
                  leave="ease-in-out duration-300"
                  leaveFrom="opacity-100"
                  leaveTo="opacity-0"
                >
                  <div className="absolute left-full top-0 flex w-16 justify-center pt-5">
                    <button
                      type="button"
                      className="-m-2.5 p-2.5"
                      onClick={() => setSidebarOpen(false)}
                    >
                      <span className="sr-only">Close sidebar</span>
                      <XMarkIcon className="h-6 w-6 text-white" aria-hidden="true" />
                    </button>
                  </div>
                </Transition.Child>
                
                <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-gradient-to-br from-blue-200 via-green-200 to-emerald-200 px-6 pb-2 shadow-xl">
                  <div className="flex h-16 shrink-0 items-center">
                    <div className="relative">
                      <ShieldAlert className="h-8 w-8 text-green-600 drop-shadow-lg" />
                      <div className="absolute inset-0 bg-green-400 rounded-full blur-sm opacity-60 animate-pulse"></div>
                    </div>
                    <span className="ml-2 text-xl font-bold bg-gradient-to-r from-blue-600 via-green-600 to-emerald-600 bg-clip-text text-transparent">
                      SafeText Guardian
                    </span>
                  </div>
                  <nav className="flex flex-1 flex-col">
                    <ul role="list" className="flex flex-1 flex-col gap-y-7">
                      <li>
                        <ul role="list" className="-mx-2 space-y-1">
                          {navigation.map((item) => {
                            const Icon = iconMap[item.icon as keyof typeof iconMap]
                            const isActive = location.pathname === item.href
                            const colors = navItemColors[item.name] || navItemColors.Dashboard
                            
                            return (
                              <li key={item.name}>
                                <Link
                                  to={item.href}
                                  className={cn(
                                    isActive
                                      ? `${colors.bg} ${colors.active} text-gray-900 shadow-md transform scale-105`
                                      : `text-gray-700 ${colors.hover} ${colors.bg}`,
                                    'group flex gap-x-3 rounded-lg p-3 text-sm leading-6 font-semibold transition-all duration-200 ease-in-out hover:shadow-lg hover:scale-[1.02]'
                                  )}
                                >
                                  <Icon
                                    className={cn(
                                      isActive ? colors.icon : 'text-gray-400',
                                      'h-6 w-6 shrink-0 transition-all duration-200 group-hover:scale-110',
                                      !isActive && (colors.icon.includes('purple') ? 'group-hover:text-purple-500' :
                                                   colors.icon.includes('blue') ? 'group-hover:text-blue-500' :
                                                   colors.icon.includes('green') ? 'group-hover:text-green-500' :
                                                   colors.icon.includes('orange') ? 'group-hover:text-orange-500' :
                                                   colors.icon.includes('red') ? 'group-hover:text-red-500' :
                                                   colors.icon.includes('indigo') ? 'group-hover:text-indigo-500' :
                                                   colors.icon.includes('teal') ? 'group-hover:text-teal-500' :
                                                   colors.icon.includes('pink') ? 'group-hover:text-teal-500' :
                                                   colors.icon.includes('green-600') ? 'group-hover:text-green-600' : 'group-hover:text-gray-500')
                                    )}
                                    aria-hidden="true"
                                  />
                                  {item.name}
                                </Link>
                              </li>
                            )
                          })}
                        </ul>
                      </li>
                    </ul>
                  </nav>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition.Root>

      {/* Static sidebar for desktop */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-64 lg:flex-col">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto border-r-2 border-green-400 bg-gradient-to-br from-blue-200 via-green-200 to-emerald-200 px-6 shadow-2xl">
          <div className="flex h-16 shrink-0 items-center">
            <div className="relative">
              <ShieldAlert className="h-8 w-8 text-green-600 drop-shadow-lg relative z-10" />
              <div className="absolute inset-0 bg-green-400 rounded-full blur-sm opacity-60 animate-pulse"></div>
            </div>
            <span className="ml-2 text-xl font-bold bg-gradient-to-r from-blue-600 via-green-600 to-emerald-600 bg-clip-text text-transparent">
              SafeText Guardian
            </span>
          </div>
          <nav className="flex flex-1 flex-col">
            <ul role="list" className="flex flex-1 flex-col gap-y-7">
              <li>
                <ul role="list" className="-mx-2 space-y-1">
                  {navigation.map((item) => {
                    const Icon = iconMap[item.icon as keyof typeof iconMap]
                    const isActive = location.pathname === item.href
                    const colors = navItemColors[item.name] || navItemColors.Dashboard
                    
                    return (
                      <li key={item.name}>
                        <Link
                          to={item.href}
                          className={cn(
                            isActive
                              ? `${colors.bg} ${colors.active} text-gray-900 shadow-md transform scale-105`
                              : `text-gray-700 ${colors.hover} ${colors.bg}`,
                            'group flex gap-x-3 rounded-lg p-3 text-sm leading-6 font-semibold transition-all duration-200 ease-in-out hover:shadow-lg hover:scale-[1.02]'
                          )}
                        >
                          <Icon
                            className={cn(
                              isActive ? colors.icon : 'text-gray-400',
                              'h-6 w-6 shrink-0 transition-all duration-200 group-hover:scale-110',
                              !isActive && (colors.icon.includes('purple') ? 'group-hover:text-purple-500' :
                                           colors.icon.includes('blue') ? 'group-hover:text-blue-500' :
                                           colors.icon.includes('green') ? 'group-hover:text-green-500' :
                                           colors.icon.includes('orange') ? 'group-hover:text-orange-500' :
                                           colors.icon.includes('red') ? 'group-hover:text-red-500' :
                                           colors.icon.includes('indigo') ? 'group-hover:text-indigo-500' :
                                           colors.icon.includes('teal') ? 'group-hover:text-teal-500' :
                                           colors.icon.includes('pink') ? 'group-hover:text-teal-500' :
                                           colors.icon.includes('green-600') ? 'group-hover:text-green-600' : 'group-hover:text-gray-500')
                            )}
                            aria-hidden="true"
                          />
                          {item.name}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </>
  )
}
