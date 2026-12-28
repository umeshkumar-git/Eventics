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

    const { eventId } = await request.json()

    if (!eventId) {
      return NextResponse.json(
        { error: 'Event ID is required' },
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

    // Get all attendees for the event
    const { data: registrations, error: regError } = await supabaseAdmin
      .from('registrations')
      .select('*, events(*), profiles(*)')
      .eq('event_id', eventId)
      .eq('attended', true)

    if (regError || !registrations || registrations.length === 0) {
      return NextResponse.json(
        { error: 'No attendees found for this event' },
        { status: 404 }
      )
    }

    // Generate certificates for all attendees
    const certificates = await Promise.all(
      registrations.map(async (registration: any) => {
        const buffer = await generateCertificate({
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

        return {
          userId: registration.user_id,
          userName: registration.profiles.full_name,
          buffer: buffer.toString('base64')
        }
      })
    )

    return NextResponse.json({
      success: true,
      count: certificates.length,
      certificates: certificates.map((cert: any) => ({
        userId: cert.userId,
        userName: cert.userName,
        // Return base64 encoded PDF for download
        data: cert.buffer
      }))
    })
  } catch {
    console.error('Bulk certificate generation error')
    return NextResponse.json(
      { error: 'Failed to generate certificates' },
      { status: 500 }
    )
  }
}
