'use client'

import { useState, useEffect } from 'react'
import { Bell, X, Check, CheckCheck } from 'lucide-react'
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

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await getCurrentUser()
      setUser(currentUser)
      if (currentUser) {
        await loadNotifications(currentUser.id)
        setupRealtimeSubscription(currentUser.id)
        
        // Check if we should show permission prompt (only once)
        const shouldShow = notificationManager.shouldShowPermissionPrompt()
        setShowPermissionPrompt(shouldShow)
      }
    }
    loadUser()
  }, [])

  const loadNotifications = async (userId: string) => {
    setLoading(true)
    try {
      const [notifs, count] = await Promise.all([
        NotificationService.getUserNotifications(userId, 10),
        NotificationService.getUnreadCount(userId)
      ])
      setNotifications(notifs)
      setUnreadCount(count)
    } catch (error) {
      console.error('Error loading notifications:', error)
    } finally {
      setLoading(false)
    }
  }

  const setupRealtimeSubscription = (userId: string) => {
    const subscription = NotificationService.subscribeToUserNotifications(
      userId,
      (newNotification) => {
        setNotifications(prev => [newNotification, ...prev.slice(0, 9)])
        setUnreadCount(prev => prev + 1)
        
        // Show browser notification if permission granted
        notificationManager.showNotification(newNotification.title, {
          body: newNotification.message,
          icon: '/favicon.ico'
        })
      }
    )

    return () => subscription.unsubscribe()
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
      <div className="relative">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="relative text-white hover:bg-zinc-900"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge 
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-white text-black"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 z-50">
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg text-white">Notifications</CardTitle>
                <div className="flex items-center space-x-2">
                  {unreadCount > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleMarkAllAsRead}
                      className="text-xs text-gray-400 hover:text-white hover:bg-zinc-800"
                    >
                      <CheckCheck className="h-4 w-4 mr-1" />
                      Mark all read
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsOpen(false)}
                    className="text-gray-400 hover:text-white hover:bg-zinc-800"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-4 text-center text-sm text-gray-500">
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-500">
                  No notifications yet
                </div>
              ) : (
                <div className="max-h-96 overflow-y-auto">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-4 border-b border-zinc-800 hover:bg-zinc-800 ${
                        !notification.read ? 'bg-zinc-800' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <h4 className={`text-sm font-medium ${
                              !notification.read ? 'text-white' : 'text-gray-400'
                            }`}>
                              {notification.title}
                            </h4>
                            {!notification.read && (
                              <div className="w-2 h-2 bg-white rounded-full"></div>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            {notification.message}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            {formatTimeAgo(notification.created_at)}
                          </p>
                        </div>
                        <div className="flex items-center space-x-1 ml-2">
                          {!notification.read && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleMarkAsRead(notification.id)}
                              className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-zinc-700"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(notification.id)}
                            className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-zinc-700"
                          >
                            <X className="h-4 w-4" />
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
      {showPermissionPrompt && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm">
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-2">
                  <Bell className="h-5 w-5 text-white" />
                  <CardTitle className="text-sm text-white">Enable Notifications</CardTitle>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDismissPrompt}
                  className="h-6 w-6 p-0 text-gray-400 hover:text-white hover:bg-zinc-800"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <CardDescription className="text-sm mb-4 text-gray-400">
                Get notified about event updates, registrations, and important announcements.
              </CardDescription>
              <div className="flex space-x-2">
                <Button 
                  onClick={handleEnableNotifications}
                  size="sm"
                  className="flex-1 bg-white text-black hover:bg-gray-200"
                >
                  <CheckCheck className="w-4 h-4 mr-2" />
                  Enable
                </Button>
                <Button 
                  variant="outline" 
                  onClick={handleDismissPrompt}
                  size="sm"
                  className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700"
                >
                  Not Now
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  )
}