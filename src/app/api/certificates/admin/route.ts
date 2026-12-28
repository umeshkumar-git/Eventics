import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { generateCertificate } from '@/lib/certificate'
import { requireAdmin } from '@/lib/auth-server'

// Force Node.js runtime for PDFKit compatibility
export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    // Check authentication and admin role
    const authResult = await requireAdmin(request)
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    const { registrationId } = await request.json()

    if (!registrationId) {
      return NextResponse.json(
        { error: 'Registration ID is required' },
        { status: 400 }
      )
    }

    const supabaseAdmin = getSupabaseAdmin()
    if (!supabaseAdmin) {
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      )
    }

    // Get registration details
    const { data: registration, error: regError } = await supabaseAdmin
      .from('registrations')
      .select('*, events(*), profiles(*)')
      .eq('id', registrationId)
      .eq('attended', true)
      .single()

    if (regError || !registration) {
      return NextResponse.json(
        { error: 'Registration not found or user has not attended' },
        { status: 404 }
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
        'Content-Disposition': `attachment; filename="certificate-${registration.profiles.full_name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.pdf"`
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
