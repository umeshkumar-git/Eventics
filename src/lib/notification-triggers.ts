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

          // Trigger email sending asynchronously (fire and forget)
          console.log(`📧 Triggering ${emails.length} event creation emails in background...`)
          
          // Use fetch to call our email API endpoint (non-blocking)
          fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'https://eventics.vercel.app'}/api/send-emails`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ emails })
          }).catch(err => console.error('❌ Error triggering emails:', err))
        }
      }
    } catch (error) {
      console.error('❌ Error sending event creation notifications:', error)
    }
  }

  // Send notification when event details are updated (INSTANT)
  static async onEventUpdated(eventId: string, eventTitle: string, changes: string[], createdBy: string) {
    try {
      if (!supabaseAdmin) {
        console.error('❌ Supabase admin client not configured')
        return
      }

      console.log(`📧 Starting event update notifications for event: ${eventId}`)

      // Get event details
      const { data: event, error: eventError } = await supabaseAdmin
        .from('events')
        .select('*')
        .eq('id', eventId)
        .single()

      if (eventError) {
        console.error('❌ Error fetching event:', eventError)
        throw eventError
      }

      console.log(`✅ Event details fetched: ${event.title}`)

      // Get all registered users for this event
      const { data: registrations, error: regError } = await supabaseAdmin
        .from('registrations')
        .select('user_id')
        .eq('event_id', eventId)

      if (regError) {
        console.error('❌ Error fetching registrations:', regError)
        throw regError
      }

      console.log(`✅ Found ${registrations?.length || 0} registrations`)

      if (registrations && registrations.length > 0) {
        // Get user details separately to avoid join issues
        const userIds = registrations.map(r => r.user_id)
        const { data: users, error: usersError } = await supabaseAdmin
          .from('profiles')
          .select('id, email, full_name')
          .in('id', userIds)

        if (usersError) {
          console.error('❌ Error fetching user profiles:', usersError)
          throw usersError
        }

        console.log(`✅ Found ${users?.length || 0} user profiles`)

        if (users && users.length > 0) {
          const changesList = changes.join(', ')
          const template = NotificationTemplates.eventUpdated(eventTitle, changesList)
          
          // Create in-app notifications
          const notifications = users.map(user => ({
            user_id: user.id,
            type: 'event_updated' as const,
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

          console.log(`✅ INSTANT: Sent event update notifications to ${users.length} registered users`)

          // Send email notifications
          const eventDate = new Date(event.date).toLocaleDateString('en-US', { 
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
          })
          
          const emails = users.map(user => {
            const emailTemplate = EmailTemplates.eventUpdated(
              user.full_name,
              eventTitle,
              changesList,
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

          console.log(`📧 Triggering ${emails.length} event update emails in background...`)

          // Use fetch to call our email API endpoint (non-blocking)
          fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'https://eventics.vercel.app'}/api/send-emails`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ emails })
          }).catch(err => console.error('❌ Error triggering emails:', err))
        }
      } else {
        console.log('ℹ️ No registered users found for this event')
      }
    } catch (error) {
      console.error('❌ Error sending event update notifications:', error)
      throw error
    }
  }

  // Send notification when user registers for event (INSTANT)
  static async onRegistrationConfirmed(userId: string, eventTitle: string, eventId: string, qrCode?: string) {
    try {
      if (!supabaseAdmin) {
        console.error('❌ Supabase admin client not configured')
        return
      }

      // Get user and event details
      const [userResult, eventResult] = await Promise.all([
        supabaseAdmin.from('profiles').select('email, full_name').eq('id', userId).single(),
        supabaseAdmin.from('events').select('*').eq('id', eventId).single()
      ])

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

      console.log(`✅ INSTANT: Sent registration confirmation to user ${userId}`)

      // Send email confirmation
      if (userResult.data && eventResult.data && qrCode) {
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

        EmailService.sendEmail({
          to: userResult.data.email,
          subject: emailTemplate.subject,
          html: emailTemplate.html
        }).catch(err => console.error('❌ Error sending registration email:', err))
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
      if (!supabaseAdmin) {
        console.error('❌ Supabase admin client not configured')
        return
      }

      console.log(`📧 Starting event cancellation notifications for event: ${eventId}`)

      // Get all registered users for this event
      const { data: registrations, error: regError } = await supabaseAdmin
        .from('registrations')
        .select('user_id')
        .eq('event_id', eventId)

      if (regError) {
        console.error('❌ Error fetching registrations:', regError)
        throw regError
      }

      console.log(`✅ Found ${registrations?.length || 0} registrations`)

      if (registrations && registrations.length > 0) {
        // Get user details separately to avoid join issues
        const userIds = registrations.map(r => r.user_id)
        const { data: users, error: usersError } = await supabaseAdmin
          .from('profiles')
          .select('id, email, full_name')
          .in('id', userIds)

        if (usersError) {
          console.error('❌ Error fetching user profiles:', usersError)
          throw usersError
        }

        console.log(`✅ Found ${users?.length || 0} user profiles`)

        if (users && users.length > 0) {
          const template = NotificationTemplates.eventCancelled(eventTitle)
          
          // Create in-app notifications
          const notifications = users.map(user => ({
            user_id: user.id,
            type: 'event_cancelled' as const,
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

          console.log(`✅ INSTANT: Sent event cancellation notifications to ${users.length} users`)

          // Send email notifications
          const emails = users.map(user => {
            const emailTemplate = EmailTemplates.eventCancelled(
              user.full_name,
              eventTitle
            )
            return {
              to: user.email,
              subject: emailTemplate.subject,
              html: emailTemplate.html
            }
          })

          console.log(`📧 Triggering ${emails.length} event cancellation emails in background...`)

          // Use fetch to call our email API endpoint (non-blocking)
          fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'https://eventics.vercel.app'}/api/send-emails`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ emails })
          }).catch(err => console.error('❌ Error triggering emails:', err))
        }
      } else {
        console.log('ℹ️ No registered users found for this event')
      }
    } catch (error) {
      console.error('❌ Error sending event cancellation notifications:', error)
      throw error
    }
  }
}