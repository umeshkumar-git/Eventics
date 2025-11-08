import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { generateCertificate } from '@/lib/certificate'
import { getServerUser } from '@/lib/auth-server'

// Force Node.js runtime for PDFKit compatibility
export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const user = await getServerUser(request)
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { eventId } = await request.json()

    if (!eventId) {
      return NextResponse.json(
        { error: 'Event ID is required' },
        { status: 400 }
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
      .eq('user_id', user.id)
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
