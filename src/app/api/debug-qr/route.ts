import { NextRequest, NextResponse } from 'next/server'
import { supabase, supabaseAdmin } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { qr_data } = body

    // Parse QR code data
    let parsedData
    try {
      parsedData = JSON.parse(qr_data)
    } catch (parseError) {
      return NextResponse.json({ 
        error: 'Invalid QR code format',
        rawData: qr_data,
        parseError: parseError instanceof Error ? parseError.message : 'Unknown parse error'
      }, { status: 400 })
    }

    const { eventId, userId, registrationId } = parsedData

    // Use admin client for debugging to bypass RLS
    const dbClient = supabaseAdmin || supabase

    // First check database connection and basic queries
    const { data: events, error: eventsError } = await dbClient
      .from('events')
      .select('id, title')
      .limit(5)

    const { data: profiles, error: profilesError } = await dbClient
      .from('profiles')
      .select('id, full_name')
      .limit(5)

    // Get all registrations to compare (without joins first to see if data exists)
    const { data: allRegistrations, error: regError } = await dbClient
      .from('registrations')
      .select('id, event_id, user_id, attended')

    console.log('Database check:', {
      events: events?.length || 0,
      profiles: profiles?.length || 0,
      registrations: allRegistrations?.length || 0,
      errors: { eventsError, profilesError, regError }
    })

    // If we have registrations, get the full data with joins
    let fullRegistrations = null
    if (allRegistrations && allRegistrations.length > 0) {
      const { data: fullRegs } = await dbClient
        .from('registrations')
        .select(`
          id, 
          event_id, 
          user_id, 
          attended,
          events (id, title),
          profiles (id, full_name, email)
        `)
      fullRegistrations = fullRegs
    }

    // Find exact match
    const exactMatch = allRegistrations?.find(r => 
      r.id === registrationId && 
      r.event_id === eventId && 
      r.user_id === userId
    )

    // Find partial matches
    const idMatch = allRegistrations?.find(r => r.id === registrationId)
    const eventUserMatch = allRegistrations?.find(r => 
      r.event_id === eventId && r.user_id === userId
    )

    return NextResponse.json({
      scannedData: { eventId, userId, registrationId },
      databaseStatus: {
        eventsCount: events?.length || 0,
        profilesCount: profiles?.length || 0,
        registrationsCount: allRegistrations?.length || 0,
        errors: {
          events: eventsError?.message || null,
          profiles: profilesError?.message || null,
          registrations: regError?.message || null
        },
        usingServiceRole: !!supabaseAdmin
      },
      totalRegistrations: allRegistrations?.length || 0,
      matches: {
        exact: exactMatch ? {
          id: exactMatch.id,
          eventId: exactMatch.event_id,
          userId: exactMatch.user_id,
          attended: exactMatch.attended
        } : null,
        byId: idMatch ? {
          id: idMatch.id,
          eventId: idMatch.event_id,
          userId: idMatch.user_id
        } : null,
        byEventAndUser: eventUserMatch ? {
          id: eventUserMatch.id,
          eventId: eventUserMatch.event_id,
          userId: eventUserMatch.user_id
        } : null
      },
      allRegistrations: allRegistrations?.map(r => ({
        id: r.id,
        eventId: r.event_id,
        userId: r.user_id,
        attended: r.attended
      })) || [],
      availableEvents: events?.map(e => ({ id: e.id, title: e.title })) || [],
      availableProfiles: profiles?.map(p => ({ id: p.id, name: p.full_name })) || []
    })
  } catch (error) {
    console.error('Debug QR error:', error)
    return NextResponse.json({ 
      error: 'Failed to debug QR code',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}