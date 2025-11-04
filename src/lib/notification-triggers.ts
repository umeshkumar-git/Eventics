// Automatic notification triggers for Eventics events
import { NotificationService, NotificationTemplates } from './notifications'
import { supabase } from './supabase'

export class NotificationTriggers {
  // Send notification when new event is created (INSTANT)
  static async onEventCreated(eventId: string, eventTitle: string, createdBy: string) {
    try {
      // Get all users except the creator (optimized query)
      const { data: users } = await supabase
        .from('profiles')
        .select('id')
        .neq('id', createdBy)
        .limit(1000) // Prevent overwhelming the system

      if (users && users.length > 0) {
        const template = NotificationTemplates.eventCreated(eventTitle)
        
        // Batch notifications for better performance
        const batchSize = 50
        for (let i = 0; i < users.length; i += batchSize) {
          const batch = users.slice(i, i + batchSize)
          const promises = batch.map((user: any) =>
            NotificationService.create(
              user.id,
              'event_created',
              template.title,
              template.message,
              { 
                event_id: eventId, 
                event_title: eventTitle,
                action_url: `/dashboard`,
                priority: 'normal'
              }
            )
          )

          await Promise.all(promises)
        }
        
        console.log(`✅ INSTANT: Sent event creation notifications to ${users.length} users`)
      }
    } catch (error) {
      console.error('❌ Error sending event creation notifications:', error)
    }
  }

  // Send notification when event details are updated (INSTANT)
  static async onEventUpdated(eventId: string, eventTitle: string, changes: string[], createdBy: string) {
    try {
      // Get all registered users for this event (optimized)
      const { data: registrations } = await supabase
        .from('registrations')
        .select('user_id')
        .eq('event_id', eventId)

      if (registrations && registrations.length > 0) {
        const changesList = changes.join(', ')
        const template = NotificationTemplates.eventUpdated(eventTitle, changesList)
        
        // Send notification to all registered users instantly
        const promises = registrations.map((reg: any) =>
          NotificationService.create(
            reg.user_id,
            'event_updated',
            template.title,
            template.message,
            { 
              event_id: eventId, 
              event_title: eventTitle,
              changes: changes,
              action_url: `/dashboard`,
              priority: 'high'
            }
          )
        )

        await Promise.all(promises)
        console.log(`✅ INSTANT: Sent event update notifications to ${registrations.length} registered users`)
      }
    } catch (error) {
      console.error('❌ Error sending event update notifications:', error)
    }
  }

  // Send notification when user registers for event (INSTANT)
  static async onRegistrationConfirmed(userId: string, eventTitle: string, eventId: string) {
    try {
      const template = NotificationTemplates.registrationConfirmed(eventTitle)
      
      await NotificationService.create(
        userId,
        'registration_confirmed',
        template.title,
        template.message,
        { 
          event_id: eventId, 
          event_title: eventTitle,
          action_url: `/dashboard`,
          priority: 'normal'
        }
      )

      console.log(`✅ INSTANT: Sent registration confirmation to user ${userId}`)
    } catch (error) {
      console.error('❌ Error sending registration confirmation notification:', error)
    }
  }

  // Send notification when attendance is marked (INSTANT)
  static async onAttendanceMarked(userId: string, eventTitle: string, eventId: string) {
    try {
      const template = NotificationTemplates.attendanceMarked(eventTitle)
      
      await NotificationService.create(
        userId,
        'attendance_marked',
        template.title,
        template.message,
        { 
          event_id: eventId, 
          event_title: eventTitle,
          action_url: `/dashboard`,
          priority: 'normal'
        }
      )

      // Trigger certificate ready notification instantly (no delay needed)
      await NotificationTriggers.onCertificateReady(userId, eventTitle, eventId)

      console.log(`✅ INSTANT: Sent attendance confirmation to user ${userId}`)
    } catch (error) {
      console.error('❌ Error sending attendance confirmation notification:', error)
    }
  }

  // Send notification when certificate is ready (INSTANT)
  static async onCertificateReady(userId: string, eventTitle: string, eventId: string) {
    try {
      const template = NotificationTemplates.certificateReady(eventTitle)
      
      await NotificationService.create(
        userId,
        'certificate_ready',
        template.title,
        template.message,
        { 
          event_id: eventId, 
          event_title: eventTitle,
          action_url: `/dashboard`,
          priority: 'high'
        }
      )

      console.log(`✅ INSTANT: Certificate ready notification sent to user ${userId}`)
    } catch (error) {
      console.error('❌ Error sending certificate ready notification:', error)
    }
  }

  // Send event reminder notifications (run daily via cron)
  static async sendEventReminders() {
    try {
      // Get events happening tomorrow
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const tomorrowStr = tomorrow.toISOString().split('T')[0]
      
      // Get events happening in the next 24 hours
      const { data: upcomingEvents } = await supabase
        .from('events')
        .select(`
          id,
          title,
          date,
          time,
          location,
          registrations!inner (
            user_id,
            attended
          )
        `)
        .eq('date', tomorrowStr)
        .eq('registrations.attended', false)

      if (upcomingEvents && upcomingEvents.length > 0) {
        for (const event of upcomingEvents) {
          const template = NotificationTemplates.eventReminder(event.title, '24 hours')
          
          // Send reminder to all registered users who haven't attended
          const promises = event.registrations.map((reg: any) =>
            NotificationService.create(
              reg.user_id,
              'event_reminder',
              template.title,
              template.message,
              { 
                event_id: event.id, 
                event_title: event.title,
                event_date: event.date,
                event_time: event.time,
                event_location: event.location,
                action_url: `/dashboard`,
                priority: 'high'
              }
            )
          )

          await Promise.all(promises)
          console.log(`Sent reminders for event: ${event.title} to ${event.registrations.length} users`)
        }
      }

      console.log(`Event reminder notifications sent for ${upcomingEvents?.length || 0} events`)
    } catch (error) {
      console.error('Error sending event reminder notifications:', error)
    }
  }



  // Send bulk notifications to all users
  static async sendBulkNotification(
    title: string, 
    message: string, 
    type: 'announcement' | 'maintenance' | 'update' = 'announcement',
    excludeUserIds: string[] = []
  ) {
    try {
      let query = supabase
        .from('profiles')
        .select('id')

      if (excludeUserIds.length > 0) {
        query = query.not('id', 'in', `(${excludeUserIds.join(',')})`)
      }

      const { data: users } = await query

      if (users && users.length > 0) {
        const promises = users.map((user: any) =>
          NotificationService.create(
            user.id,
            type as any,
            title,
            message,
            { 
              priority: 'normal',
              bulk_notification: true
            }
          )
        )

        await Promise.all(promises)
        console.log(`Sent bulk notification to ${users.length} users`)
      }
    } catch (error) {
      console.error('Error sending bulk notification:', error)
    }
  }

  // Send notification when event is cancelled
  static async onEventCancelled(eventId: string, eventTitle: string) {
    try {
      // Get all registered users for this event
      const { data: registrations } = await supabase
        .from('registrations')
        .select('user_id')
        .eq('event_id', eventId)

      if (registrations) {
        const template = NotificationTemplates.eventCancelled(eventTitle)
        
        const promises = registrations.map((reg: any) =>
          NotificationService.create(
            reg.user_id,
            'event_cancelled',
            template.title,
            template.message,
            { event_id: eventId, event_title: eventTitle }
          )
        )

        await Promise.all(promises)
        console.log(`Sent event cancellation notifications to ${registrations.length} users`)
      }
    } catch (error) {
      console.error('Error sending event cancellation notifications:', error)
    }
  }
}