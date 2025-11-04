import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  return NextResponse.json({ 
    message: 'QR scan API is working',
    timestamp: new Date().toISOString()
  })
}

export async function POST(request: NextRequest) {
  console.log('QR scan API called')
  try {
    const body = await request.json()
    console.log('Request body:', body)
    const { qr_data } = body

    // Parse QR code data
    let parsedData
    try {
      parsedData = JSON.parse(qr_data)
    } catch (parseError) {
      console.error('QR parse error:', parseError)
      return NextResponse.json({ error: 'Invalid QR code format' }, { status: 400 })
    }

    const { eventId, userId, registrationId } = parsedData

    // Verify registration exists
    const { data: registration, error: regError } = await supabase
      .from('registrations')
      .select(`
        *,
        events (title, date),
        profiles (full_name, email)
      `)
      .eq('id', registrationId)
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .single()

    if (regError || !registration) {
      return NextResponse.json({ error: 'Invalid registration' }, { status: 404 })
    }

    // Mark as attended
    const { error: updateError } = await supabase
      .from('registrations')
      .update({ attended: true })
      .eq('id', registrationId)

    if (updateError) throw updateError

    // Send attendance confirmation notification
    if (!registration.attended) {
      try {
        const { NotificationTriggers } = await import('@/lib/notification-triggers')
        await NotificationTriggers.onAttendanceMarked(
          registration.user_id,
          registration.events.title,
          registration.event_id
        )
      } catch (notificationError) {
        console.error('Error sending attendance notification:', notificationError)
        // Don't fail the scan if notification fails
      }
    }

    return NextResponse.json({
      success: true,
      participant: registration.profiles.full_name,
      event: registration.events.title,
      already_attended: registration.attended
    })
  } catch (error) {
    console.error('Error scanning QR code:', error)
    return NextResponse.json({ error: 'Failed to process QR code' }, { status: 500 })
  }
}