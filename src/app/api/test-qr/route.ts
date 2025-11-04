import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { createRegistrationData } from '@/lib/qr-generator'

export async function GET() {
  try {
    // Get the first available event and registration for testing
    const { data: events, error: eventsError } = await supabase
      .from('events')
      .select('id, title')
      .limit(1)

    if (eventsError || !events || events.length === 0) {
      return NextResponse.json({ 
        error: 'No events available for testing. Create an event first.' 
      }, { status: 404 })
    }

    const { data: registrations, error: regError } = await supabase
      .from('registrations')
      .select('id, user_id, event_id')
      .eq('event_id', events[0].id)
      .limit(1)

    if (regError || !registrations || registrations.length === 0) {
      return NextResponse.json({ 
        error: 'No registrations available for testing. Register for an event first.' 
      }, { status: 404 })
    }

    const registration = registrations[0]
    const qrData = createRegistrationData(
      registration.event_id,
      registration.user_id,
      registration.id
    )

    return NextResponse.json({
      success: true,
      qrData,
      eventTitle: events[0].title,
      registrationId: registration.id,
      message: 'Valid test QR data generated from existing registration'
    })
  } catch (error) {
    console.error('Error generating test QR:', error)
    return NextResponse.json({ 
      error: 'Failed to generate test QR data' 
    }, { status: 500 })
  }
}