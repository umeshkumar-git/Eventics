import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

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

    // Get all registrations to compare
    const { data: allRegistrations } = await supabase
      .from('registrations')
      .select(`
        id, 
        event_id, 
        user_id, 
        attended,
        events!inner (id, title),
        profiles!inner (id, full_name, email)
      `)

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
      totalRegistrations: allRegistrations?.length || 0,
      matches: {
        exact: exactMatch ? {
          id: exactMatch.id,
          eventId: exactMatch.event_id,
          userId: exactMatch.user_id,
          attended: exactMatch.attended,
          eventTitle: (exactMatch.events as any)?.title,
          userName: (exactMatch.profiles as any)?.full_name
        } : null,
        byId: idMatch ? {
          id: idMatch.id,
          eventId: idMatch.event_id,
          userId: idMatch.user_id,
          eventTitle: (idMatch.events as any)?.title,
          userName: (idMatch.profiles as any)?.full_name
        } : null,
        byEventAndUser: eventUserMatch ? {
          id: eventUserMatch.id,
          eventId: eventUserMatch.event_id,
          userId: eventUserMatch.user_id,
          eventTitle: (eventUserMatch.events as any)?.title,
          userName: (eventUserMatch.profiles as any)?.full_name
        } : null
      },
      allRegistrations: allRegistrations?.map(r => ({
        id: r.id,
        eventId: r.event_id,
        userId: r.user_id,
        attended: r.attended,
        eventTitle: (r.events as any)?.title,
        userName: (r.profiles as any)?.full_name
      })) || []
    })
  } catch (error) {
    console.error('Debug QR error:', error)
    return NextResponse.json({ 
      error: 'Failed to debug QR code',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}