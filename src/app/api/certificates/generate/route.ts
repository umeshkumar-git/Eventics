import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { requireAuth } from '@/lib/auth-server'
import { generateCertificate } from '@/lib/certificate'

// Force Node.js runtime for PDFKit compatibility
export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAuth(request)
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const { eventId, userId } = await request.json()

    if (!eventId) {
      return NextResponse.json(
        { error: 'Event ID is required' },
        { status: 400 }
      )
    }

    const targetUserId = authResult.profile.role === 'admin' && userId ? userId : authResult.user.id
    if (userId && userId !== authResult.user.id && authResult.profile.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const supabaseAdmin = getSupabaseAdmin()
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
      .eq('user_id', targetUserId)
      .eq('attended', true)
      .single()

    if (regError || !registration) {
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
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      )
    }

    // Get user profile
    const { data: userProfile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('full_name')
      .eq('id', targetUserId)
      .single()

    if (profileError || !userProfile) {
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
  } catch {
    console.error('Certificate generation error')
    return NextResponse.json(
      { error: 'Failed to generate certificate' },
      { status: 500 }
    )
  }
}
