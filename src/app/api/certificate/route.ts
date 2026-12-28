import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { generateCertificate } from '@/lib/certificate'
import { sendCertificateEmail } from '@/lib/email-service'

// Force Node.js runtime for PDFKit compatibility
export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAuth(request)
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const body = await request.json()
    const { registration_id } = body

    if (!registration_id) {
      return NextResponse.json({ error: 'Registration ID is required' }, { status: 400 })
    }

    const supabaseAdmin = getSupabaseAdmin()
    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 })
    }

    // Verify registration exists, user owns it (or is admin), and user attended
    const { data: registration, error: regError } = await supabaseAdmin
      .from('registrations')
      .select('id, user_id, attended, events(title, date, location), profiles(full_name, email)')
      .eq('id', registration_id)
      .single()

    if (regError || !registration) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 })
    }

    if (registration.user_id !== authResult.user.id && authResult.profile.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    if (!registration.attended) {
      return NextResponse.json({ error: 'Certificate only available for attended events' }, { status: 400 })
    }

    const eventInfo = Array.isArray(registration.events) ? registration.events[0] : registration.events
    const profileInfo = Array.isArray(registration.profiles) ? registration.profiles[0] : registration.profiles

    const eventTitle = eventInfo?.title ?? 'Event'
    const eventDate = eventInfo?.date ?? ''
    const participantName = profileInfo?.full_name ?? authResult.profile.full_name
    const participantEmail = profileInfo?.email ?? authResult.profile.email

    // Generate certificate
    const certificateBuffer = await generateCertificate({
      participantName,
      eventTitle,
      eventDate,
      eventLocation: eventInfo?.location,
      certificateId: registration_id
    })

    // Send certificate via email to the verified registered user's email
    if (participantEmail) {
      try {
        await sendCertificateEmail(participantEmail, eventTitle, certificateBuffer)
      } catch {
        console.error('Error sending certificate email')
      }
    }

    // Return certificate as downloadable file
    return new Response(new Uint8Array(certificateBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${eventTitle.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-certificate.pdf"`,
      },
    })
  } catch {
    console.error('Error generating certificate')
    return NextResponse.json({ error: 'Failed to generate certificate' }, { status: 500 })
  }
}
