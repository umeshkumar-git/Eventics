// Automatic notification triggers for Eventics events
import { NotificationTemplates } from './notifications'
import { supabaseAdmin } from './supabase'
import { EmailService, EmailTemplates } from './email'

export class NotificationTriggers {
  // Send notification when new event is created (INSTANT)
  static async onEventCreated(eventId: string, eventTitle: string, createdBy: string) {
    try {
      if (!supabaseAdmin) {
        console.error('❌ Supabase admin client not configured')
        return
      }

      // Get event details for email
      const { data: event } = await supabaseAdmin
        .from('events')
        .select('*')
        .eq('id', eventId)
        .single()

      // Get all users except the creator (optimized query) - use admin client
      const { data: users, error: usersError } = await supabaseAdmin
        .from('profiles')
        .select('id, email, full_name')
        .neq('id', createdBy)
        .limit(1000) // Prevent overwhelming the system

      if (usersError) {
        console.error('❌ Error fetching users:', usersError)
        throw usersError
      }

      if (users && users.length > 0) {
        const template = NotificationTemplates.eventCreated(eventTitle)
        
        // Create all in-app notifications at once using admin client
        const notifications = users.map(user => ({
          user_id: user.id,
          type: 'event_created',
          title: template.title,
          message: template.message
        }))

        const { error: insertError } = await supabaseAdmin
          .from('notifications')
          .insert(notifications)

        if (insertError) {
          console.error('❌ Error inserting notifications:', insertError)
          throw insertError
        }
        
        console.log(`✅ INSTANT: Sent event creation notifications to ${users.length} users`)

        // Send email notifications in background (don't wait)
        if (event) {
          const eventDate = new Date(event.date).toLocaleDateString('en-US', { 
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
          })
          
          const emails = users.map(user => {
            const emailTemplate = EmailTemplates.eventCreated(
              eventTitle,
              eventDate,
              event.time,
              event.location
            )
            return {
              to: user.email,
              subject: emailTemplate.subject,
              html: emailTemplate.html
            }
          })

          // Send emails asynchronously
          EmailService.sendBulkEmails(emails).catch(err => 
            console.error('❌ Error sending event creation emails:', err)
          )
        }
      }
    } catch (error) {
      console.error('❌ Error sending event creation notifications:', error)
    }
  }

  // Send notification when event details are updated (INSTANT)
  static async onEventUpdated(eventId: string, eventTitle: string, changes: string[], createdBy: string) {
    try {
      console.log('📝 onEventUpdated triggered')
      console.log('Event ID:', eventId)
      console.log('Event Title:', eventTitle)
      console.log('Changes:', changes)
      
      if (!supabaseAdmin) {
        console.error('❌ Supabase admin client not configured')
        return
      }

      // Get event details
      const { data: event } = await supabaseAdmin
        .from('events')
        .select('*')
        .eq('id', eventId)
        .single()

      // Get all registered users for this event with their details
      const { data: registrations, error: regError } = await supabaseAdmin
        .from('registrations')
        .select(`
          user_id,
          profiles!inner (
            email,
            full_name
          )
        `)
        .eq('event_id', eventId)

      if (regError) {
        console.error('❌ Error fetching registrations:', regError)
        throw regError
      }

      console.log(`📊 Found ${registrations?.length || 0} registered users for event update`)

      if (registrations && registrations.length > 0) {
        const changesList = changes.join(', ')
        const template = NotificationTemplates.eventUpdated(eventTitle, changesList)
        
        // Create in-app notifications
        const notifications = registrations.map(reg => ({
          user_id: reg.user_id,
          type: 'event_updated',
          title: template.title,
          message: template.message
        }))

        const { error: insertError } = await supabaseAdmin
          .from('notifications')
          .insert(notifications)

        if (insertError) {
          console.error('❌ Error inserting notifications:', insertError)
          throw insertError
        }

        console.log(`✅ INSTANT: Sent event update notifications to ${registrations.length} registered users`)

        // Send email notifications
        if (event) {
          const eventDate = new Date(event.date).toLocaleDateString('en-US', { 
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
          })
          
          const emails = registrations.map((reg: any) => {
            const emailTemplate = EmailTemplates.eventUpdated(
              reg.profiles.full_name,
              eventTitle,
              changesList,
              eventDate,
              event.time,
              event.location
            )
            return {
              to: reg.profiles.email,
              subject: emailTemplate.subject,
              html: emailTemplate.html
            }
          })

          // Send emails asynchronously
          EmailService.sendBulkEmails(emails).catch(err => 
            console.error('❌ Error sending event update emails:', err)
          )
        }
      }
    } catch (error) {
      console.error('❌ Error sending event update notifications:', error)
    }
  }

  // Send notification when user registers for event (INSTANT)
  static async onRegistrationConfirmed(userId: string, eventTitle: string, eventId: string, qrCode?: string) {
    try {
      console.log('✅ onRegistrationConfirmed triggered')
      console.log('User ID:', userId)
      console.log('Event Title:', eventTitle)
      console.log('Event ID:', eventId)
      console.log('QR Code provided:', qrCode ? 'Yes' : 'No')
      
      if (!supabaseAdmin) {
        console.error('❌ Supabase admin client not configured')
        return
      }

      // Get user and event details
      console.log('📊 Fetching user and event details...')
      const [userResult, eventResult] = await Promise.all([
        supabaseAdmin.from('profiles').select('email, full_name').eq('id', userId).single(),
        supabaseAdmin.from('events').select('*').eq('id', eventId).single()
      ])

      console.log('User data:', userResult.data ? 'Found' : 'Not found')
      console.log('Event data:', eventResult.data ? 'Found' : 'Not found')

      const template = NotificationTemplates.registrationConfirmed(eventTitle)
      
      const { error } = await supabaseAdmin
        .from('notifications')
        .insert({
          user_id: userId,
          type: 'registration_confirmed',
          title: template.title,
          message: template.message
        })

      if (error) {
        console.error('❌ Error inserting notification:', error)
        throw error
      }

      console.log(`✅ INSTANT: Sent in-app registration confirmation to user ${userId}`)

      // Send email confirmation
      if (userResult.data && eventResult.data && qrCode) {
        console.log('📧 Preparing registration confirmation email...')
        console.log('Recipient:', userResult.data.email)
        
        const eventDate = new Date(eventResult.data.date).toLocaleDateString('en-US', { 
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
        })
        
        const emailTemplate = EmailTemplates.registrationConfirmed(
          userResult.data.full_name,
          eventTitle,
          eventDate,
          eventResult.data.time,
          eventResult.data.location,
          qrCode
        )

        console.log('📤 Sending registration email...')
        EmailService.sendEmail({
          to: userResult.data.email,
          subject: emailTemplate.subject,
          html: emailTemplate.html
        }).then(() => {
          console.log('✅ Registration email sent successfully')
        }).catch(err => {
          console.error('❌ Error sending registration email:', err)
        })
      } else {
        console.log('⚠️ Missing data for email:')
        console.log('- User data:', userResult.data ? 'OK' : 'MISSING')
        console.log('- Event data:', eventResult.data ? 'OK' : 'MISSING')
        console.log('- QR Code:', qrCode ? 'OK' : 'MISSING')
      }
    } catch (error) {
      console.error('❌ Error sending registration confirmation notification:', error)
    }
  }

  // Send notification when attendance is marked (INSTANT)
  static async onAttendanceMarked(userId: string, eventTitle: string, eventId: string) {
    try {
      if (!supabaseAdmin) {
        console.error('❌ Supabase admin client not configured')
        return
      }

      const template = NotificationTemplates.attendanceMarked(eventTitle)
      
      const { error } = await supabaseAdmin
        .from('notifications')
        .insert({
          user_id: userId,
          type: 'attendance_marked',
          title: template.title,
          message: template.message
        })

      if (error) {
        console.error('❌ Error inserting notification:', error)
        throw error
      }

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
      if (!supabaseAdmin) {
        console.error('❌ Supabase admin client not configured')
        return
      }

      const template = NotificationTemplates.certificateReady(eventTitle)
      
      const { error } = await supabaseAdmin
        .from('notifications')
        .insert({
          user_id: userId,
          type: 'certificate_ready',
          title: template.title,
          message: template.message
        })

      if (error) {
        console.error('❌ Error inserting notification:', error)
        throw error
      }

      console.log(`✅ INSTANT: Certificate ready notification sent to user ${userId}`)
    } catch (error) {
      console.error('❌ Error sending certificate ready notification:', error)
    }
  }

  // Send event reminder notifications (run daily via cron)
  static async sendEventReminders() {
    try {
      if (!supabaseAdmin) {
        console.error('❌ Supabase admin client not configured')
        return
      }

      // Get events happening tomorrow
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const tomorrowStr = tomorrow.toISOString().split('T')[0]
      
      // Get events happening in the next 24 hours
      const { data: upcomingEvents } = await supabaseAdmin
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
          const notifications = event.registrations.map((reg: any) => ({
            user_id: reg.user_id,
            type: 'event_reminder',
            title: template.title,
            message: template.message
          }))

          const { error } = await supabaseAdmin
            .from('notifications')
            .insert(notifications)

          if (error) {
            console.error(`❌ Error inserting reminders for event ${event.title}:`, error)
          } else {
            console.log(`Sent reminders for event: ${event.title} to ${event.registrations.length} users`)
          }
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
    type: 'event_reminder' | 'event_created' | 'event_updated' = 'event_reminder',
    excludeUserIds: string[] = []
  ) {
    try {
      if (!supabaseAdmin) {
        console.error('❌ Supabase admin client not configured')
        return
      }

      let query = supabaseAdmin
        .from('profiles')
        .select('id')

      if (excludeUserIds.length > 0) {
        query = query.not('id', 'in', `(${excludeUserIds.join(',')})`)
      }

      const { data: users, error: usersError } = await query

      if (usersError) {
        console.error('❌ Error fetching users:', usersError)
        throw usersError
      }

      if (users && users.length > 0) {
        const notifications = users.map(user => ({
          user_id: user.id,
          type,
          title,
          message
        }))

        const { error: insertError } = await supabaseAdmin
          .from('notifications')
          .insert(notifications)

        if (insertError) {
          console.error('❌ Error inserting notifications:', insertError)
          throw insertError
        }

        console.log(`Sent bulk notification to ${users.length} users`)
      }
    } catch (error) {
      console.error('Error sending bulk notification:', error)
    }
  }

  // Send notification when event is cancelled
  static async onEventCancelled(eventId: string, eventTitle: string) {
    try {
      console.log('❌ onEventCancelled triggered')
      console.log('Event ID:', eventId)
      console.log('Event Title:', eventTitle)
      
      if (!supabaseAdmin) {
        console.error('❌ Supabase admin client not configured')
        return
      }

      // Get all registered users for this event with their details
      const { data: registrations, error: regError } = await supabaseAdmin
        .from('registrations')
        .select(`
          user_id,
          profiles!inner (
            email,
            full_name
          )
        `)
        .eq('event_id', eventId)

      if (regError) {
        console.error('❌ Error fetching registrations:', regError)
        throw regError
      }

      console.log(`📊 Found ${registrations?.length || 0} registered users for event cancellation`)

      if (registrations && registrations.length > 0) {
        const template = NotificationTemplates.eventCancelled(eventTitle)
        
        // Create in-app notifications
        const notifications = registrations.map(reg => ({
          user_id: reg.user_id,
          type: 'event_cancelled',
          title: template.title,
          message: template.message
        }))

        const { error: insertError } = await supabaseAdmin
          .from('notifications')
          .insert(notifications)

        if (insertError) {
          console.error('❌ Error inserting notifications:', insertError)
          throw insertError
        }

        console.log(`✅ Sent event cancellation notifications to ${registrations.length} users`)

        // Send email notifications
        const emails = registrations.map((reg: any) => {
          const emailTemplate = EmailTemplates.eventCancelled(
            reg.profiles.full_name,
            eventTitle
          )
          return {
            to: reg.profiles.email,
            subject: emailTemplate.subject,
            html: emailTemplate.html
          }
        })

        // Send emails asynchronously
        EmailService.sendBulkEmails(emails).catch(err => 
          console.error('❌ Error sending event cancellation emails:', err)
        )
      }
    } catch (error) {
      console.error('❌ Error sending event cancellation notifications:', error)
    }
  }
}