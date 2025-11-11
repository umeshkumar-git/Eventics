import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { generateCertificate } from '@/lib/certificate'
import { sendCertificateEmail } from '@/lib/email-service'

// Force Node.js runtime for PDFKit compatibility
export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { registration_id, participant_name, participant_email, event_title, event_date } = body

    // Verify registration exists and user attended
    const { data: registration, error: regError } = await supabase
      .from('registrations')
      .select('attended')
      .eq('id', registration_id)
      .single()

    if (regError || !registration) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 })
    }

    if (!registration.attended) {
      return NextResponse.json({ error: 'Certificate only available for attended events' }, { status: 400 })
    }

    // Generate certificate
    const certificateBuffer = await generateCertificate({
      participantName: participant_name,
      eventTitle: event_title,
      eventDate: event_date,
      certificateId: registration_id
    })

    // Send certificate via email
    try {
      await sendCertificateEmail(participant_email, event_title, certificateBuffer)
    } catch (emailError) {
      console.error('Error sending certificate email:', emailError)
    }

    // Return certificate as downloadable file
    return new Response(new Uint8Array(certificateBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${event_title}-certificate.pdf"`,
      },
    })
  } catch (error) {
    console.error('Error generating certificate:', error)
    return NextResponse.json({ error: 'Failed to generate certificate' }, { status: 500 })
  }
}