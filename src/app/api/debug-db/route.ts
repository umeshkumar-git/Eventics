import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  try {
    // Get events
    const { data: events, error: eventsError } = await supabase
      .from('events')
      .select('id, title, date, created_at')
      .order('created_at', { ascending: false })
      .limit(10)

    // Get registrations
    const { data: registrations, error: regError } = await supabase
      .from('registrations')
      .select(`
        id, 
        user_id, 
        event_id, 
        attended, 
        created_at,
        events (title),
        profiles (full_name, email)
      `)
      .order('created_at', { ascending: false })
      .limit(10)

    // Get profiles
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, email, created_at')
      .order('created_at', { ascending: false })
      .limit(10)

    return NextResponse.json({
      database_status: 'connected',
      timestamp: new Date().toISOString(),
      counts: {
        events: events?.length || 0,
        registrations: registrations?.length || 0,
        profiles: profiles?.length || 0
      },
      data: {
        events: events || [],
        registrations: registrations || [],
        profiles: profiles || []
      },
      errors: {
        events: eventsError?.message || null,
        registrations: regError?.message || null,
        profiles: profilesError?.message || null
      }
    })
  } catch (error) {
    console.error('Database debug error:', error)
    return NextResponse.json({
      database_status: 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}