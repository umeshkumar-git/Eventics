// Notifications System for Eventics
import { supabase } from './supabase'

export type NotificationType = 
  | 'event_created' 
  | 'event_updated' 
  | 'registration_confirmed'
  | 'attendance_marked'
  | 'certificate_ready'
  | 'event_reminder'
  | 'event_cancelled'
  | 'general'

export interface AppNotification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  message: string
  data?: Record<string, any>
  read: boolean
  created_at: string
}

export class NotificationService {
  // Create a new notification
  static async create(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    data?: Record<string, any>
  ): Promise<AppNotification | null> {
    try {
      // Note: 'data' field is not in the database schema, kept for API compatibility
      const { data: notification, error } = await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          type,
          title,
          message,
          read: false
        })
        .select()
        .single()

      if (error) throw error
      return notification
    } catch (error) {
      console.error('Error creating notification:', error)
      return null
    }
  }

  // Get user notifications
  static async getUserNotifications(
    userId: string,
    limit: number = 20,
    unreadOnly: boolean = false
  ): Promise<AppNotification[]> {
    try {
      let query = supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit)

      if (unreadOnly) {
        query = query.eq('read', false)
      }

      const { data, error } = await query

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Error fetching notifications:', error)
      return []
    }
  }

  // Mark notification as read
  static async markAsRead(notificationId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId)

      return !error
    } catch (error) {
      console.error('Error marking notification as read:', error)
      return false
    }
  }

  // Mark all user notifications as read
  static async markAllAsRead(userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', userId)
        .eq('read', false)

      return !error
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
      return false
    }
  }

  // Get unread count
  static async getUnreadCount(userId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('read', false)

      if (error) throw error
      return count || 0
    } catch (error) {
      console.error('Error getting unread count:', error)
      return 0
    }
  }

  // Delete notification
  static async delete(notificationId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId)

      return !error
    } catch (error) {
      console.error('Error deleting notification:', error)
      return false
    }
  }

  // Delete all notifications for a user
  static async deleteAll(userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', userId)

      return !error
    } catch (error) {
      console.error('Error deleting all notifications:', error)
      return false
    }
  }

  // Subscribe to real-time notifications
  static subscribeToUserNotifications(
    userId: string,
    onNotification: (notification: AppNotification) => void
  ) {
    return supabase
      .channel(`notifications-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          onNotification(payload.new as AppNotification)
        }
      )
      .subscribe()
  }
}

// Notification Templates
export class NotificationTemplates {
  static eventCreated(eventTitle: string) {
    return {
      title: 'New Event Available!',
      message: `"${eventTitle}" is now open for registration. Don't miss out - register now!`
    }
  }

  static eventUpdated(eventTitle: string, changes: string) {
    return {
      title: 'Event Update',
      message: `Important changes to "${eventTitle}": ${changes}. Please check the updated details.`
    }
  }

  static registrationConfirmed(eventTitle: string) {
    return {
      title: 'Registration Confirmed',
      message: `You're all set for "${eventTitle}"! Check your email for your QR code.`
    }
  }

  static attendanceMarked(eventTitle: string) {
    return {
      title: 'Attendance Recorded',
      message: `Great! Your attendance for "${eventTitle}" has been confirmed. Certificate coming soon!`
    }
  }

  static certificateReady(eventTitle: string) {
    return {
      title: 'Certificate Ready!',
      message: `Congratulations! Your certificate for "${eventTitle}" is ready for download.`
    }
  }

  static eventReminder(eventTitle: string, timeUntil: string) {
    return {
      title: 'Event Reminder',
      message: `"${eventTitle}" starts in ${timeUntil}. Get ready to join us!`
    }
  }

  static eventCancelled(eventTitle: string) {
    return {
      title: 'Event Cancelled',
      message: `We're sorry, but "${eventTitle}" has been cancelled. We'll notify you of any rescheduled dates.`
    }
  }

  static eventSoon(eventTitle: string, hoursUntil: number) {
    return {
      title: 'Event Starting Soon!',
      message: `"${eventTitle}" starts in ${hoursUntil} hours. Make sure you have your QR code ready!`
    }
  }

  static eventStarted(eventTitle: string) {
    return {
      title: 'Event Started!',
      message: `"${eventTitle}" has just begun. Join us now if you haven't already!`
    }
  }

  static registrationDeadline(eventTitle: string, hoursLeft: number) {
    return {
      title: 'Registration Closing Soon',
      message: `Only ${hoursLeft} hours left to register for "${eventTitle}". Don't miss out!`
    }
  }

  static eventFull(eventTitle: string) {
    return {
      title: 'Event Full!',
      message: `"${eventTitle}" has reached maximum capacity. Join the waitlist to be notified of cancellations.`
    }
  }

  static waitlistNotification(eventTitle: string) {
    return {
      title: 'Spot Available!',
      message: `A spot just opened up for "${eventTitle}"! Register now before it's gone.`
    }
  }
}