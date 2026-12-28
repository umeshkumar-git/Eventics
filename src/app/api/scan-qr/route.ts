import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth-server'
import { isPublicSupabaseConfigured } from '@/lib/env'

export async function GET(request: NextRequest) {
  const authResult = await requireAdmin(request)
  if ('error' in authResult) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status })
  }

  return NextResponse.json({
    message: 'QR scan API is working',
    timestamp: new Date().toISOString(),
    configured: isPublicSupabaseConfigured() && !!getSupabaseAdmin(),
  })
}

export async function POST(request: NextRequest) {
  const authResult = await requireAdmin(request)
  if ('error' in authResult) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status })
  }

  const supabaseAdmin = getSupabaseAdmin()
  if (!supabaseAdmin) {
    console.error('Supabase admin client not configured')
    return NextResponse.json(
      { error: 'Server configuration error' },
      { status: 500 }
    )
  }

  try {
    const body = await request.json()
    const { qr_data } = body

    if (!qr_data || typeof qr_data !== 'string') {
      return NextResponse.json({ error: 'Invalid QR code format' }, { status: 400 })
    }

    // Parse QR code data
    let parsedData: { eventId?: string; userId?: string; registrationId?: string }
    try {
      parsedData = JSON.parse(qr_data)
    } catch {
      return NextResponse.json({ error: 'Invalid QR code format' }, { status: 400 })
    }

    const { eventId, userId, registrationId } = parsedData
    if (!eventId || !userId || !registrationId) {
      return NextResponse.json({ error: 'Invalid QR code payload' }, { status: 400 })
    }

    // Verify registration exists using admin client to bypass RLS
    const { data: registration, error: regError } = await supabaseAdmin
      .from('registrations')
      .select(`
        id,
        event_id,
        user_id,
        attended,
        events (title, date),
        profiles (full_name, email)
      `)
      .eq('id', registrationId)
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .single()

    if (regError || !registration) {
      return NextResponse.json(
        { error: 'Invalid registration - QR code not found in database' },
        { status: 404 }
      )
    }

    // Mark as attended using admin client
    const { error: updateError } = await supabaseAdmin
      .from('registrations')
      .update({ attended: true })
      .eq('id', registrationId)

    if (updateError) throw updateError

    const eventInfo = Array.isArray(registration.events) ? registration.events[0] : registration.events
    const profileInfo = Array.isArray(registration.profiles) ? registration.profiles[0] : registration.profiles

    // Send attendance confirmation notification
    if (!registration.attended && eventInfo?.title) {
      try {
        const { NotificationTriggers } = await import('@/lib/notification-triggers')
        await NotificationTriggers.onAttendanceMarked(
          registration.user_id,
          eventInfo.title,
          registration.event_id
        )
      } catch {
        console.error('Error sending attendance notification')
      }
    }

    return NextResponse.json({
      success: true,
      participant: profileInfo?.full_name ?? 'Participant',
      event: eventInfo?.title ?? 'Event',
      already_attended: registration.attended
    })
  } catch {
    console.error('Error scanning QR code')
    return NextResponse.json({ error: 'Failed to process QR code' }, { status: 500 })
  }
}
