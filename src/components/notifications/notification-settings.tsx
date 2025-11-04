'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Bell, BellOff, Settings, CheckCircle, XCircle, RotateCcw } from 'lucide-react'
import { notificationManager } from '@/lib/notification-permission'

export function NotificationSettings() {
  const [permission, setPermission] = useState<NotificationPermission>('default')
  const [isSupported, setIsSupported] = useState(false)
  const [isRequesting, setIsRequesting] = useState(false)

  useEffect(() => {
    setIsSupported(notificationManager.isSupported())
    setPermission(notificationManager.getPermission())
  }, [])

  const handleEnableNotifications = async () => {
    setIsRequesting(true)
    try {
      const newPermission = await notificationManager.requestPermission()
      setPermission(newPermission)
      
      if (newPermission === 'granted') {
        // Show test notification
        notificationManager.showNotification('Notifications Enabled!', {
          body: 'You&apos;ll now receive updates about events and registrations.',
        })
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error)
    } finally {
      setIsRequesting(false)
    }
  }

  const handleTestNotification = () => {
    notificationManager.showNotification('Test Notification', {
      body: 'This is a test notification from Eventics!',
      icon: '/favicon.ico'
    })
  }

  const handleReset = () => {
    notificationManager.reset()
    setPermission(notificationManager.getPermission())
  }

  const getPermissionStatus = () => {
    switch (permission) {
      case 'granted':
        return {
          icon: <CheckCircle className="w-5 h-5 text-green-600" />,
          text: 'Enabled',
          description: 'You&apos;ll receive browser notifications for important updates.',
          variant: 'default' as const
        }
      case 'denied':
        return {
          icon: <XCircle className="w-5 h-5 text-red-600" />,
          text: 'Blocked',
          description: 'Notifications are blocked. You can enable them in your browser settings.',
          variant: 'destructive' as const
        }
      default:
        return {
          icon: <Bell className="w-5 h-5 text-gray-600" />,
          text: 'Not Set',
          description: 'Click below to enable browser notifications.',
          variant: 'secondary' as const
        }
    }
  }

  if (!isSupported) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BellOff className="w-5 h-5 mr-2" />
            Browser Notifications
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">
            Browser notifications are not supported in this browser.
          </p>
        </CardContent>
      </Card>
    )
  }

  const status = getPermissionStatus()

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Settings className="w-5 h-5 mr-2" />
          Notification Settings
        </CardTitle>
        <CardDescription>
          Manage your browser notification preferences
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {status.icon}
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-medium">Browser Notifications</span>
                <Badge variant={status.variant}>{status.text}</Badge>
              </div>
              <p className="text-sm text-gray-600 mt-1">
                {status.description}
              </p>
            </div>
          </div>
        </div>

        <div className="flex space-x-2">
          {permission === 'default' && (
            <Button 
              onClick={handleEnableNotifications}
              disabled={isRequesting}
            >
              {isRequesting ? (
                <>
                  <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  Enabling...
                </>
              ) : (
                <>
                  <Bell className="w-4 h-4 mr-2" />
                  Enable Notifications
                </>
              )}
            </Button>
          )}

          {permission === 'granted' && (
            <Button 
              variant="outline"
              onClick={handleTestNotification}
            >
              <Bell className="w-4 h-4 mr-2" />
              Test Notification
            </Button>
          )}

          {permission === 'denied' && (
            <div className="text-sm text-gray-600">
              <p>To enable notifications:</p>
              <ol className="list-decimal list-inside mt-2 space-y-1">
                <li>Click the lock icon in your browser&apos;s address bar</li>
                <li>Change notifications from &quot;Block&quot; to &quot;Allow&quot;</li>
                <li>Refresh the page</li>
              </ol>
            </div>
          )}

          {process.env.NODE_ENV === 'development' && (
            <Button 
              variant="outline"
              size="sm"
              onClick={handleReset}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset (Dev)
            </Button>
          )}
        </div>

        <div className="text-xs text-gray-500 space-y-1">
          <p><strong>What you&apos;ll be notified about:</strong></p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>New events available for registration</li>
            <li>Registration confirmations</li>
            <li>Attendance confirmations</li>
            <li>Certificate availability</li>
            <li>Event reminders and updates</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}