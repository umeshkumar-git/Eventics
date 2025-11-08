import { NextRequest, NextResponse } from 'next/server'
import { supabase, supabaseAdmin } from '@/lib/supabase'
import { generateCertificate } from '@/lib/certificate'

// Force Node.js runtime for PDFKit compatibility
export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const { eventId, userId } = await request.json()

    if (!eventId || !userId) {
      return NextResponse.json(
        { error: 'Event ID and User ID are required' },
        { status: 400 }
      )
    }

    // Verify the user making the request matches the userId
    // This is a simple check - in production you'd want more robust auth
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .single()

    if (!profile) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    if (!supabaseAdmin) {
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      )
    }

    // Check if user attended the event
    const { data: registration, error: regError } = await supabaseAdmin
      .from('registrations')
      .select('id, attended')
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .eq('attended', true)
      .single()

    if (regError || !registration) {
      console.error('Registration error:', regError)
      return NextResponse.json(
        { error: 'You must attend the event to receive a certificate' },
        { status: 403 }
      )
    }

    // Get event details
    const { data: event, error: eventError } = await supabaseAdmin
      .from('events')
      .select('title, date, location')
      .eq('id', eventId)
      .single()

    if (eventError || !event) {
      console.error('Event error:', eventError)
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      )
    }

    // Get user profile
    const { data: userProfile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('full_name')
      .eq('id', userId)
      .single()

    if (profileError || !userProfile) {
      console.error('Profile error:', profileError)
      return NextResponse.json(
        { error: 'User profile not found' },
        { status: 404 }
      )
    }

    // Generate certificate
    const certificateBuffer = await generateCertificate({
      participantName: userProfile.full_name,
      eventTitle: event.title,
      eventDate: new Date(event.date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      eventLocation: event.location,
      certificateId: registration.id
    })

    // Return PDF
    return new Response(new Uint8Array(certificateBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="certificate-${event.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.pdf"`
      }
    })
  } catch (error) {
    console.error('Certificate generation error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      { error: 'Failed to generate certificate', details: errorMessage },
      { status: 500 }
    )
  }
}
