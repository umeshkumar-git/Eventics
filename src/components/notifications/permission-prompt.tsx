'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Bell, X, CheckCircle } from 'lucide-react'
import { notificationManager } from '@/lib/notification-permission'

export function NotificationPermissionPrompt() {
  const [showPrompt, setShowPrompt] = useState(false)
  const [isRequesting, setIsRequesting] = useState(false)

  useEffect(() => {
    // Only show prompt if notifications are supported and haven't been requested
    const shouldShow = notificationManager.shouldShowPermissionPrompt()
    setShowPrompt(shouldShow)
  }, [])

  const handleEnableNotifications = async () => {
    setIsRequesting(true)
    try {
      const permission = await notificationManager.requestPermission()
      
      if (permission === 'granted') {
        // Show a test notification
        notificationManager.showNotification('Notifications Enabled!', {
          body: 'You\'ll now receive updates about events and registrations.',
          icon: '/favicon.ico'
        })
      }
      
      setShowPrompt(false)
    } catch (error) {
      console.error('Error requesting notification permission:', error)
    } finally {
      setIsRequesting(false)
    }
  }

  const handleDismiss = () => {
    // Mark as requested even if dismissed to prevent showing again
    notificationManager.requestPermission()
    setShowPrompt(false)
  }

  if (!showPrompt) {
    return null
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm">
      <Card className="shadow-lg border-blue-200">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-2">
              <Bell className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-sm">Enable Notifications</CardTitle>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              className="h-6 w-6 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <CardDescription className="text-sm mb-4">
            Get notified about event updates, registrations, and important announcements.
          </CardDescription>
          <div className="flex space-x-2">
            <Button 
              onClick={handleEnableNotifications}
              disabled={isRequesting}
              size="sm"
              className="flex-1"
            >
              {isRequesting ? (
                <>
                  <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  Enabling...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Enable
                </>
              )}
            </Button>
            <Button 
              variant="outline" 
              onClick={handleDismiss}
              size="sm"
            >
              Not Now
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}