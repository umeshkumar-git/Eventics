'use client'

import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Bell, X, Check, CheckCheck, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NotificationService, AppNotification } from '@/lib/notifications'
import { getCurrentUser } from '@/lib/auth'
import { notificationManager } from '@/lib/notification-permission'

export function NotificationBell() {
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false)
  const [hasNewNotification, setHasNewNotification] = useState(false)
  const bellRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let subscription: any = null
    let pollInterval: NodeJS.Timeout | null = null
    
    const loadUser = async () => {
      const currentUser = await getCurrentUser()
      setUser(currentUser)
      if (currentUser) {
        await loadNotifications(currentUser.id)
        
        // Set up real-time subscription
        subscription = setupRealtimeSubscription(currentUser.id)
        
        // Check if we should show permission prompt (only once)
        const shouldShow = notificationManager.shouldShowPermissionPrompt()
        setShowPermissionPrompt(shouldShow)
        
        // Poll for new notifications every 30 seconds as backup
        pollInterval = setInterval(() => {
          loadNotifications(currentUser.id, true)
        }, 30000)
      }
    }
    
    loadUser()
    
    // Cleanup function
    return () => {
      if (subscription) {
        subscription.unsubscribe()
      }
      if (pollInterval) {
        clearInterval(pollInterval)
      }
    }
  }, [])
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  const loadNotifications = async (userId: string, isBackgroundRefresh = false) => {
    if (!isBackgroundRefresh) {
      setLoading(true)
    }
    try {
      const [notifs, count] = await Promise.all([
        NotificationService.getUserNotifications(userId, 10),
        NotificationService.getUnreadCount(userId)
      ])
      
      // Check if there are new notifications
      if (isBackgroundRefresh && count > unreadCount) {
        setHasNewNotification(true)
        setTimeout(() => setHasNewNotification(false), 3000)
      }
      
      setNotifications(notifs)
      setUnreadCount(count)
    } catch (error) {
      console.error('Error loading notifications:', error)
    } finally {
      if (!isBackgroundRefresh) {
        setLoading(false)
      }
    }
  }

  const setupRealtimeSubscription = (userId: string) => {
    console.log('🔔 Setting up real-time notification subscription for user:', userId)
    
    const channel = NotificationService.subscribeToUserNotifications(
      userId,
      (newNotification) => {
        console.log('🔔 New notification received in real-time:', newNotification)
        setNotifications(prev => [newNotification, ...prev.slice(0, 9)])
        setUnreadCount(prev => prev + 1)
        setHasNewNotification(true)
        setTimeout(() => setHasNewNotification(false), 3000)
        
        // Show browser notification if permission granted
        notificationManager.showNotification(newNotification.title, {
          body: newNotification.message,
          icon: '/favicon.ico'
        })
      }
    )

    // Log subscription status
    channel.on('system', {}, (status) => {
      console.log('🔔 Subscription status:', status)
    })

    console.log('Real-time subscription channel created')
    return channel
  }

  const handleMarkAsRead = async (notificationId: string) => {
    const success = await NotificationService.markAsRead(notificationId)
    if (success) {
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      )
      setUnreadCount(prev => Math.max(0, prev - 1))
    }
  }

  const handleMarkAllAsRead = async () => {
    if (!user) return
    
    const success = await NotificationService.markAllAsRead(user.id)
    if (success) {
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
      setUnreadCount(0)
    }
  }

  const handleDelete = async (notificationId: string) => {
    const success = await NotificationService.delete(notificationId)
    if (success) {
      setNotifications(prev => prev.filter(n => n.id !== notificationId))
      const deletedNotif = notifications.find(n => n.id === notificationId)
      if (deletedNotif && !deletedNotif.read) {
        setUnreadCount(prev => Math.max(0, prev - 1))
      }
    }
  }

  const handleClearAll = async () => {
    if (!user) return
    if (!confirm('Are you sure you want to clear all notifications?')) return
    
    const success = await NotificationService.deleteAll(user.id)
    if (success) {
      setNotifications([])
      setUnreadCount(0)
    }
  }

  const handleEnableNotifications = async () => {
    try {
      const permission = await notificationManager.requestPermission()
      setShowPermissionPrompt(false)
      
      if (permission === 'granted') {
        notificationManager.showNotification('Notifications Enabled!', {
          body: 'You\'ll now receive updates about events and registrations.',
          icon: '/favicon.ico'
        })
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error)
    }
  }

  const handleDismissPrompt = () => {
    notificationManager.requestPermission() // Mark as requested
    setShowPermissionPrompt(false)
  }

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 1) return 'Just now'
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return `${Math.floor(diffInMinutes / 1440)}d ago`
  }

  return (
    <>
      <div className="relative" ref={bellRef}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className={`relative text-white hover:bg-zinc-900 transition-all ${
            hasNewNotification ? 'animate-bounce' : ''
          }`}
        >
          <Bell className={`h-5 w-5 transition-transform ${
            hasNewNotification ? 'animate-pulse' : ''
          }`} />
          {unreadCount > 0 && (
            <Badge 
              className={`absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-white text-black transition-all ${
                hasNewNotification ? 'scale-110 animate-pulse' : ''
              }`}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>

      {isOpen && (
        <div className="fixed sm:absolute right-2 sm:right-0 top-16 sm:top-full mt-2 w-[calc(100vw-1rem)] sm:w-80 md:w-96 z-50 animate-fade-in-down max-w-md">
          <Card className="bg-zinc-900 border-zinc-800 shadow-2xl">
            <CardHeader className="pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base sm:text-lg text-white flex items-center gap-2">
                  Notifications
                  {unreadCount > 0 && (
                    <Badge variant="secondary" className="bg-white text-black text-xs">
                      {unreadCount}
                    </Badge>
                  )}
                </CardTitle>
                <div className="flex items-center space-x-1 sm:space-x-2">
                  {unreadCount > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleMarkAllAsRead}
                      className="text-xs text-gray-400 hover:text-white hover:bg-zinc-800 transition-colors px-2 sm:px-3"
                      title="Mark all as read"
                    >
                      <CheckCheck className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
                      <span className="hidden sm:inline">Mark all read</span>
                    </Button>
                  )}
                  {notifications.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearAll}
                      className="text-xs text-gray-400 hover:text-red-400 hover:bg-zinc-800 transition-colors px-2 sm:px-3"
                      title="Clear all notifications"
                    >
                      <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 sm:mr-1" />
                      <span className="hidden sm:inline">Clear all</span>
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsOpen(false)}
                    className="text-gray-400 hover:text-white hover:bg-zinc-800 transition-colors px-2"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-3 sm:p-4 text-center text-xs sm:text-sm text-gray-500">
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-3 sm:p-4 text-center text-xs sm:text-sm text-gray-500">
                  No notifications yet
                </div>
              ) : (
                <div className="max-h-[60vh] sm:max-h-96 overflow-y-auto">
                  {notifications.map((notification, index) => (
                    <div
                      key={notification.id}
                      className={`p-3 sm:p-4 border-b border-zinc-800 hover:bg-zinc-800 transition-all duration-200 cursor-pointer ${
                        !notification.read ? 'bg-zinc-800/50' : ''
                      }`}
                      style={{
                        animationDelay: `${index * 50}ms`
                      }}
                    >
                      <div className="flex items-start justify-between gap-2 sm:gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className={`text-xs sm:text-sm font-medium transition-colors truncate ${
                              !notification.read ? 'text-white' : 'text-gray-400'
                            }`}>
                              {notification.title}
                            </h4>
                            {!notification.read && (
                              <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-blue-500 rounded-full animate-pulse flex-shrink-0"></div>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-gray-500 mt-1 line-clamp-2">
                            {notification.message}
                          </p>
                          <p className="text-[10px] sm:text-xs text-gray-600 mt-1 sm:mt-2 flex items-center gap-1">
                            <span className="inline-block w-1 h-1 bg-gray-600 rounded-full"></span>
                            {formatTimeAgo(notification.created_at)}
                          </p>
                        </div>
                        <div className="flex items-center space-x-0.5 sm:space-x-1 flex-shrink-0">
                          {!notification.read && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleMarkAsRead(notification.id)
                              }}
                              className="h-7 w-7 sm:h-8 sm:w-8 p-0 text-gray-400 hover:text-green-400 hover:bg-zinc-700 transition-colors"
                              title="Mark as read"
                            >
                              <Check className="h-3 w-3 sm:h-4 sm:w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDelete(notification.id)
                            }}
                            className="h-7 w-7 sm:h-8 sm:w-8 p-0 text-gray-400 hover:text-red-400 hover:bg-zinc-700 transition-colors"
                            title="Delete"
                          >
                            <X className="h-3 w-3 sm:h-4 sm:w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
      </div>

      {/* Permission Prompt - only shows once */}
      {showPermissionPrompt && typeof window !== 'undefined' && createPortal(
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-[9999] max-w-sm animate-fade-in-up">
          <Card className="bg-zinc-900 border-zinc-800 shadow-2xl">
            <CardHeader className="pb-3 px-3 sm:px-6 pt-3 sm:pt-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-2">
                  <Bell className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                  <CardTitle className="text-xs sm:text-sm text-white">Enable Notifications</CardTitle>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDismissPrompt}
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white hover:bg-zinc-800 transition-all duration-200"
                >
                  <X className="h-3 w-3 sm:h-4 sm:w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0 px-3 sm:px-6 pb-3 sm:pb-6">
              <CardDescription className="text-xs sm:text-sm mb-3 sm:mb-4 text-gray-400">
                Get notified about event updates, registrations, and important announcements.
              </CardDescription>
              <div className="flex space-x-2">
                <Button 
                  onClick={handleEnableNotifications}
                  size="sm"
                  className="flex-1 bg-white text-black hover:bg-gray-200 transition-all duration-200 text-xs sm:text-sm"
                >
                  <CheckCheck className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                  Enable
                </Button>
                <Button 
                  variant="outline" 
                  onClick={handleDismissPrompt}
                  size="sm"
                  className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 transition-all duration-200 text-xs sm:text-sm"
                >
                  Not Now
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>,
        document.body
      )}
    </>
  )
}