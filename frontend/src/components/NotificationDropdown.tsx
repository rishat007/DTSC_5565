import React, { Fragment, useEffect, useState } from 'react'
import { Menu, Transition } from '@headlessui/react'
import { BellIcon } from '@heroicons/react/24/outline'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import { apiService } from '@/services/api'
import { Notification } from '@/types'
import { cn } from '@/utils'
import toast from 'react-hot-toast'

export function NotificationDropdown() {
  const queryClient = useQueryClient()
  const [showBadge, setShowBadge] = useState(false)

  // Fetch notifications
  const { data: notificationData, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiService.getNotifications(false, 20),
    refetchInterval: 30000, // Refetch every 30 seconds
  })

  // Fetch unread count separately for badge
  const { data: unreadCount } = useQuery({
    queryKey: ['unreadNotificationCount'],
    queryFn: () => apiService.getUnreadNotificationCount(),
    refetchInterval: 10000, // Refetch every 10 seconds for badge
  })

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: (notificationId: number) => apiService.markNotificationAsRead(notificationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['unreadNotificationCount'] })
    },
  })

  // Mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: () => apiService.markAllNotificationsAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['unreadNotificationCount'] })
      toast.success('All notifications marked as read')
    },
  })

  useEffect(() => {
    if (unreadCount && unreadCount > 0) {
      setShowBadge(true)
    } else {
      setShowBadge(false)
    }
  }, [unreadCount])

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'approval':
        return '🔔'
      case 'toxic_text':
        return '⚠️'
      case 'system':
        return 'ℹ️'
      default:
        return '📢'
    }
  }

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'approval':
        return 'bg-blue-100 text-blue-800'
      case 'toxic_text':
        return 'bg-red-100 text-red-800'
      case 'system':
        return 'bg-green-100 text-green-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.is_read) {
      markAsReadMutation.mutate(notification.notification_id)
    }
    // You can add navigation logic here based on notification type and related_id
  }

  const notifications = notificationData?.notifications || []

  return (
    <Menu as="div" className="relative">
      <Menu.Button className="-m-2.5 p-2.5 text-gray-400 hover:text-yellow-500 transition-all duration-200 hover:scale-110 relative flex items-center justify-center">
        <span className="sr-only">View notifications</span>
        <BellIcon className="h-6 w-6" aria-hidden="true" />
        {showBadge && unreadCount && unreadCount > 0 && (
          <span className="absolute top-0 right-0 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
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
        <Menu.Items className="absolute right-0 z-50 mt-2.5 w-96 origin-top-right rounded-lg bg-gradient-to-br from-blue-50 via-green-50 to-emerald-50 shadow-xl ring-2 ring-green-200/50 backdrop-blur-sm focus:outline-none max-h-[600px] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-green-200">
            <h3 className="text-sm font-semibold bg-gradient-to-r from-blue-600 via-green-600 to-emerald-600 bg-clip-text text-transparent">
              Notifications
            </h3>
            {unreadCount && unreadCount > 0 && (
              <button
                onClick={() => markAllAsReadMutation.mutate()}
                disabled={markAllAsReadMutation.isPending}
                className="text-xs text-green-600 hover:text-green-700 font-medium transition-colors"
              >
                Mark all as read
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="overflow-y-auto flex-1">
            {isLoading ? (
              <div className="p-4 text-center text-sm text-gray-500">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <BellIcon className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-500">No notifications</p>
              </div>
            ) : (
              <div className="divide-y divide-green-100">
                {notifications.map((notification) => (
                  <Menu.Item key={notification.notification_id}>
                    {({ active }) => (
                      <div
                        onClick={() => handleNotificationClick(notification)}
                        className={cn(
                          active ? 'bg-gradient-to-r from-blue-100 via-green-100 to-emerald-100' : '',
                          !notification.is_read ? 'bg-white' : 'bg-gray-50',
                          'px-4 py-3 cursor-pointer transition-all duration-200 hover:scale-[1.02]'
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <div className={cn(
                            'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-lg',
                            getNotificationColor(notification.type)
                          )}>
                            {getNotificationIcon(notification.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className={cn(
                                'text-sm font-medium',
                                !notification.is_read ? 'text-gray-900 font-bold' : 'text-gray-700'
                              )}>
                                {notification.title}
                              </p>
                              {!notification.is_read && (
                                <div className="flex-shrink-0 w-2 h-2 rounded-full bg-green-500"></div>
                              )}
                            </div>
                            <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                              {notification.message}
                            </p>
                            <p className="mt-1 text-xs text-gray-400">
                              {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </Menu.Item>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="border-t border-green-200 px-4 py-2">
              <a
                href="/notifications"
                className="text-xs text-center block text-green-600 hover:text-green-700 font-medium transition-colors"
              >
                View all notifications
              </a>
            </div>
          )}
        </Menu.Items>
      </Transition>
    </Menu>
  )
}

