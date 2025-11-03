// Automatic notification triggers for Eventics events
import { NotificationService, NotificationTemplates } from './notifications'
import { supabase } from './supabase'

export class NotificationTriggers {
  // Send notification when new event is created
  static async onEventCreated(eventId: string, eventTitle: string, createdBy: string) {
    try {
      // Get all users except the creator
      const { data: users } = await supabase
        .from('profiles')
        .select('id')
        .neq('id', createdBy)

      if (users) {
        const template = NotificationTemplates.eventCreated(eventTitle)
        
        // Send notification to all users
        const promises = users.map(user =>
          NotificationService.create(
            user.id,
            'event_created',
            template.title,
            template.message,
            { event_id: eventId, event_title: eventTitle }
          )
        )

        await Promise.all(promises)
        console.log(`Sent event creation notifications to ${users.length} users`)
      }
    } catch (error) {
      console.error('Error sending event creation notifications:', error)
    }
  }

  // Send notification when user registers for event
  static async onRegistrationConfirmed(userId: string, eventTitle: string, eventId: string) {
    try {
      const template = NotificationTemplates.registrationConfirmed(eventTitle)
      
      await NotificationService.create(
        userId,
        'registration_confirmed',
        template.title,
        template.message,
        { event_id: eventId, event_title: eventTitle }
      )

      console.log(`Sent registration confirmation notification to user ${userId}`)
    } catch (error) {
      console.error('Error sending registration confirmation notification:', error)
    }
  }

  // Send notification when attendance is marked
  static async onAttendanceMarked(userId: string, eventTitle: string, eventId: string) {
    try {
      const template = NotificationTemplates.attendanceMarked(eventTitle)
      
      await NotificationService.create(
        userId,
        'attendance_marked',
        template.title,
        template.message,
        { event_id: eventId, event_title: eventTitle }
      )

      console.log(`Sent attendance confirmation notification to user ${userId}`)
    } catch (error) {
      console.error('Error sending attendance confirmation notification:', error)
    }
  }

  // Send notification when certificate is ready
  static async onCertificateReady(userId: string, eventTitle: string, eventId: string) {
    try {
      const template = NotificationTemplates.certificateReady(eventTitle)
      
      await NotificationService.create(
        userId,
        'certificate_ready',
        template.title,
        template.message,
        { event_id: eventId, event_title: eventTitle }
      )

      console.log(`Sent certificate ready notification to user ${userId}`)
    } catch (error) {
      console.error('Error sending certificate ready notification:', error)
    }
  }

  // Send event reminder notifications
  static async sendEventReminders() {
    try {
      // Get events happening in the next 24 hours
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      
      const { data: upcomingEvents } = await supabase
        .from('events')
        .select(`
          id,
          title,
          date,
          time,
          registrations (
            user_id,
            attended
          )
        `)
        .eq('date', tomorrow.toISOString().split('T')[0])
        .eq('registrations.attended', false)

      if (upcomingEvents) {
        for (const event of upcomingEvents) {
          const template = NotificationTemplates.eventReminder(event.title, '24 hours')
          
          // Send reminder to all registered users who haven't attended
          const promises = event.registrations.map((reg: any) =>
            NotificationService.create(
              reg.user_id,
              'event_reminder',
              template.title,
              template.message,
              { event_id: event.id, event_title: event.title }
            )
          )

          await Promise.all(promises)
        }
      }

      console.log('Event reminder notifications sent')
    } catch (error) {
      console.error('Error sending event reminder notifications:', error)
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
        
        const promises = registrations.map(reg =>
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