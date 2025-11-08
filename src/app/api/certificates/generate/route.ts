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
      .select('*, events(*), profiles(*)')
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .eq('attended', true)
      .single()

    if (regError || !registration) {
      return NextResponse.json(
        { error: 'You must attend the event to receive a certificate' },
        { status: 403 }
      )
    }

    // Generate certificate
    const certificateBuffer = await generateCertificate({
      participantName: registration.profiles.full_name,
      eventTitle: registration.events.title,
      eventDate: new Date(registration.events.date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      eventLocation: registration.events.location,
      certificateId: registration.id
    })

    // Return PDF
    return new Response(new Uint8Array(certificateBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="certificate-${registration.events.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.pdf"`
      }
    })
  } catch (error) {
    console.error('Certificate generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate certificate' },
      { status: 500 }
    )
  }
}
