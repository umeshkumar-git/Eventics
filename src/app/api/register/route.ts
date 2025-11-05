import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateQRCode, createRegistrationData } from '@/lib/qr-generator'
import { sendRegistrationEmail } from '@/lib/email'
// import { NotificationTriggers } from '@/lib/notification-triggers'

// Force Node.js runtime for nodemailer compatibility
export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { event_id, user_id, user_email, event_title } = body

    // Check user role - admins cannot register for events
    const { data: userProfile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user_id)
      .single()

    if (profileError) {
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 })
    }

    if (userProfile.role === 'admin') {
      return NextResponse.json({ error: 'Admins cannot register for events' }, { status: 403 })
    }

    // Check if user is already registered
    const { data: existingRegistration } = await supabase
      .from('registrations')
      .select('id')
      .eq('event_id', event_id)
      .eq('user_id', user_id)
      .single()

    if (existingRegistration) {
      return NextResponse.json({ error: 'Already registered for this event' }, { status: 400 })
    }

    // Create registration
    const registrationId = crypto.randomUUID()
    const qrData = createRegistrationData(event_id, user_id, registrationId)
    const qrCode = await generateQRCode(qrData)

    const { data, error } = await supabase
      .from('registrations')
      .insert({
        id: registrationId,
        event_id,
        user_id,
        qr_code: qrCode,
      })
      .select()
      .single()

    if (error) throw error

    // Get event details for email
    const { data: eventData } = await supabase
      .from('events')
      .select('date, time, location')
      .eq('id', event_id)
      .single()

    // Send registration email
    try {
      await sendRegistrationEmail(user_email, event_title, qrCode, {
        date: eventData?.date ? new Date(eventData.date).toLocaleDateString() : 'TBD',
        time: eventData?.time || 'TBD',
        location: eventData?.location || 'TBD'
      })
    } catch (emailError) {
      console.error('Error sending registration email:', emailError)
      // Don't fail the registration if email fails
    }

    // Send notification
    try {
      const { NotificationTriggers } = await import('@/lib/notification-triggers')
      await NotificationTriggers.onRegistrationConfirmed(user_id, event_title, event_id)
    } catch (notificationError) {
      console.error('Error sending registration notification:', notificationError)
      // Don't fail the registration if notification fails
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error registering for event:', error)
    return NextResponse.json({ error: 'Failed to register for event' }, { status: 500 })
  }
}