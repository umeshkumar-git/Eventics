// Notification Permission Manager
// Handles browser notification permissions globally

class NotificationPermissionManager {
  private static instance: NotificationPermissionManager
  private permissionRequested = false
  private permissionStatus: NotificationPermission = 'default'

  private constructor() {
    // Check if notifications are supported
    if ('Notification' in window) {
      this.permissionStatus = Notification.permission
      // Check localStorage for previous permission request
      this.permissionRequested = localStorage.getItem('notification-permission-requested') === 'true'
    }
  }

  static getInstance(): NotificationPermissionManager {
    if (!NotificationPermissionManager.instance) {
      NotificationPermissionManager.instance = new NotificationPermissionManager()
    }
    return NotificationPermissionManager.instance
  }

  // Check if notifications are supported
  isSupported(): boolean {
    return 'Notification' in window
  }

  // Get current permission status
  getPermission(): NotificationPermission {
    if (!this.isSupported()) return 'denied'
    return Notification.permission
  }

  // Check if permission has been requested before
  hasBeenRequested(): boolean {
    return this.permissionRequested
  }

  // Request notification permission (only once)
  async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) {
      console.log('Notifications not supported in this browser')
      return 'denied'
    }

    // If already requested, return current permission
    if (this.permissionRequested) {
      return this.getPermission()
    }

    // If permission is already granted or denied, don't request again
    if (Notification.permission !== 'default') {
      this.permissionRequested = true
      localStorage.setItem('notification-permission-requested', 'true')
      return Notification.permission
    }

    try {
      console.log('Requesting notification permission...')
      const permission = await Notification.requestPermission()
      
      // Mark as requested
      this.permissionRequested = true
      this.permissionStatus = permission
      localStorage.setItem('notification-permission-requested', 'true')
      
      console.log('Notification permission result:', permission)
      return permission
    } catch (error) {
      console.error('Error requesting notification permission:', error)
      this.permissionRequested = true
      localStorage.setItem('notification-permission-requested', 'true')
      return 'denied'
    }
  }

  // Show a browser notification (if permission granted)
  showNotification(title: string, options?: NotificationOptions): Notification | null {
    if (!this.isSupported() || this.getPermission() !== 'granted') {
      return null
    }

    try {
      return new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        ...options
      })
    } catch (error) {
      console.error('Error showing notification:', error)
      return null
    }
  }

  // Reset permission state (for testing)
  reset(): void {
    this.permissionRequested = false
    localStorage.removeItem('notification-permission-requested')
  }

  // Check if we should show a permission prompt to the user
  shouldShowPermissionPrompt(): boolean {
    return (
      this.isSupported() && 
      !this.permissionRequested && 
      this.getPermission() === 'default'
    )
  }
}

// Export singleton instance
export const notificationManager = NotificationPermissionManager.getInstance()

// Convenience functions
export const requestNotificationPermission = () => notificationManager.requestPermission()
export const showBrowserNotification = (title: string, options?: NotificationOptions) => 
  notificationManager.showNotification(title, options)
export const isNotificationSupported = () => notificationManager.isSupported()
export const getNotificationPermission = () => notificationManager.getPermission()
export const shouldShowNotificationPrompt = () => notificationManager.shouldShowPermissionPrompt()