import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-server'
import { generateQRCode, createRegistrationData } from '@/lib/qr-generator'

export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAuth(request)
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const body = await request.json()
    const { event_id, event_title } = body
    const user_id = authResult.user.id

    if (!event_id) {
      return NextResponse.json({ error: 'Event ID is required' }, { status: 400 })
    }

    if (authResult.profile.role === 'admin') {
      return NextResponse.json({ error: 'Admins cannot register for events' }, { status: 403 })
    }

    // Check if user is already registered
    const { data: existingRegistration } = await authResult.supabase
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

    const { data, error } = await authResult.supabase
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

    // Send notification (includes email)
    try {
      const { NotificationTriggers } = await import('@/lib/notification-triggers')
      await NotificationTriggers.onRegistrationConfirmed(user_id, event_title || 'Event', event_id, qrCode)
    } catch {
      console.error('Error sending registration notification')
    }

    return NextResponse.json(data)
  } catch {
    console.error('Error registering for event')
    return NextResponse.json({ error: 'Failed to register for event' }, { status: 500 })
  }
}
