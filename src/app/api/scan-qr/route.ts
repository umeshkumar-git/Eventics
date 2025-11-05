import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  // Check environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  return NextResponse.json({ 
    message: 'QR scan API is working',
    timestamp: new Date().toISOString(),
    environment: {
      supabaseConfigured: !!(supabaseUrl && supabaseKey && supabaseUrl !== 'https://placeholder.supabase.co'),
      supabaseUrl: supabaseUrl ? `${supabaseUrl.substring(0, 20)}...` : 'NOT SET',
      supabaseKey: supabaseKey ? `${supabaseKey.substring(0, 10)}...` : 'NOT SET'
    }
  })
}

export async function POST(request: NextRequest) {
  console.log('QR scan API called')
  
  // Check if Supabase is configured
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  if (!supabaseUrl || !supabaseKey || supabaseUrl === 'https://placeholder.supabase.co') {
    console.error('Supabase not configured:', { supabaseUrl: !!supabaseUrl, supabaseKey: !!supabaseKey })
    return NextResponse.json({ 
      error: 'Database not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables in Vercel.' 
    }, { status: 500 })
  }
  
  try {
    const body = await request.json()
    console.log('Request body:', body)
    const { qr_data } = body

    // Parse QR code data
    let parsedData
    try {
      parsedData = JSON.parse(qr_data)
    } catch (parseError) {
      console.error('QR parse error:', parseError)
      return NextResponse.json({ error: 'Invalid QR code format' }, { status: 400 })
    }

    const { eventId, userId, registrationId } = parsedData
    console.log('Parsed QR data:', { eventId, userId, registrationId })

    // First, let's check if the registration exists at all
    const { data: registrationCheck, error: checkError } = await supabase
      .from('registrations')
      .select('id, event_id, user_id, attended')
      .eq('id', registrationId)
      .single()

    console.log('Registration check result:', { registrationCheck, checkError })

    // If registration doesn't exist by ID, let's see what registrations do exist
    if (checkError || !registrationCheck) {
      const { data: allRegistrations } = await supabase
        .from('registrations')
        .select('id, event_id, user_id, attended')
        .limit(10)
      
      console.log('Available registrations:', allRegistrations)
      
      return NextResponse.json({ 
        error: 'Invalid registration - QR code not found in database',
        debug: {
          scannedData: { eventId, userId, registrationId },
          registrationExists: false,
          availableRegistrations: allRegistrations?.map(r => ({
            id: r.id,
            eventId: r.event_id,
            userId: r.user_id
          })) || [],
          checkError: checkError?.message
        }
      }, { status: 404 })
    }

    // Now get the full registration with related data
    const { data: registration, error: regError } = await supabase
      .from('registrations')
      .select(`
        *,
        events (title, date),
        profiles (full_name, email)
      `)
      .eq('id', registrationId)
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .single()

    if (regError || !registration) {
      console.log('Full registration query failed:', regError)
      return NextResponse.json({ 
        error: 'Registration found but data mismatch',
        debug: {
          scannedData: { eventId, userId, registrationId },
          foundRegistration: registrationCheck,
          mismatch: {
            eventId: registrationCheck.event_id !== eventId,
            userId: registrationCheck.user_id !== userId
          }
        }
      }, { status: 404 })
    }

    // Mark as attended
    const { error: updateError } = await supabase
      .from('registrations')
      .update({ attended: true })
      .eq('id', registrationId)

    if (updateError) throw updateError

    // Send attendance confirmation notification
    if (!registration.attended) {
      try {
        const { NotificationTriggers } = await import('@/lib/notification-triggers')
        await NotificationTriggers.onAttendanceMarked(
          registration.user_id,
          registration.events.title,
          registration.event_id
        )
      } catch (notificationError) {
        console.error('Error sending attendance notification:', notificationError)
        // Don't fail the scan if notification fails
      }
    }

    return NextResponse.json({
      success: true,
      participant: registration.profiles.full_name,
      event: registration.events.title,
      already_attended: registration.attended
    })
  } catch (error) {
    console.error('Error scanning QR code:', error)
    return NextResponse.json({ error: 'Failed to process QR code' }, { status: 500 })
  }
}