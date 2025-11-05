import { NextResponse } from 'next/server'
import { supabase, supabaseAdmin } from '@/lib/supabase'
import { createRegistrationData } from '@/lib/qr-generator'

export async function GET() {
  try {
    // Use admin client to bypass RLS for testing
    const dbClient = supabaseAdmin || supabase
    
    // Get available events and registrations for debugging
    const { data: events, error: eventsError } = await dbClient
      .from('events')
      .select('id, title')
      .limit(5)

    const { data: registrations, error: regError } = await dbClient
      .from('registrations')
      .select('id, user_id, event_id, attended')
      .limit(5)

    console.log('Available events:', events?.length || 0)
    console.log('Available registrations:', registrations?.length || 0)

    if (eventsError || !events || events.length === 0) {
      return NextResponse.json({ 
        error: 'No events available for testing. Create an event first.',
        debug: {
          eventsError: eventsError?.message,
          eventsCount: 0,
          registrationsCount: registrations?.length || 0
        }
      }, { status: 404 })
    }

    if (regError || !registrations || registrations.length === 0) {
      return NextResponse.json({ 
        error: 'No registrations available for testing. Register for an event first.',
        debug: {
          eventsCount: events.length,
          registrationsError: regError?.message,
          registrationsCount: 0,
          availableEvents: events.map(e => ({ id: e.id, title: e.title }))
        }
      }, { status: 404 })
    }

    // Find a registration for an existing event
    const validRegistration = registrations.find(reg => 
      events.some(event => event.id === reg.event_id)
    )

    if (!validRegistration) {
      return NextResponse.json({ 
        error: 'No valid registration found that matches existing events.',
        debug: {
          eventsCount: events.length,
          registrationsCount: registrations.length,
          events: events.map(e => ({ id: e.id, title: e.title })),
          registrations: registrations.map(r => ({ 
            id: r.id, 
            eventId: r.event_id, 
            userId: r.user_id,
            attended: r.attended 
          }))
        }
      }, { status: 404 })
    }

    const matchingEvent = events.find(e => e.id === validRegistration.event_id)
    const qrData = createRegistrationData(
      validRegistration.event_id,
      validRegistration.user_id,
      validRegistration.id
    )

    return NextResponse.json({
      success: true,
      qrData,
      eventTitle: matchingEvent?.title || 'Unknown Event',
      registrationId: validRegistration.id,
      message: 'Valid test QR data generated from existing registration',
      debug: {
        eventId: validRegistration.event_id,
        userId: validRegistration.user_id,
        registrationId: validRegistration.id,
        attended: validRegistration.attended
      }
    })
  } catch (error) {
    console.error('Error generating test QR:', error)
    return NextResponse.json({ 
      error: 'Failed to generate test QR data',
      debug: {
        errorMessage: error instanceof Error ? error.message : 'Unknown error'
      }
    }, { status: 500 })
  }
}