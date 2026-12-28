import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth-server'

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('date', { ascending: true })

    if (error) throw error

    return NextResponse.json(data)
  } catch {
    console.error('Error fetching events')
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAdmin(request)
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const supabaseAdmin = getSupabaseAdmin()
    if (!supabaseAdmin) {
      console.error('Supabase admin client not configured')
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      )
    }

    const body = await request.json()
    const { title, description, date, time, location, max_participants } = body
    const created_by = authResult.user.id

    if (!title || !description || !date || !time || !location) {
      return NextResponse.json({ error: 'Missing required event fields' }, { status: 400 })
    }

    // Use admin client to bypass RLS for event creation
    const { data, error } = await supabaseAdmin
      .from('events')
      .insert({
        title,
        description,
        date,
        time,
        location,
        max_participants: typeof max_participants === 'number' ? max_participants : 50,
        created_by
      })
      .select()
      .single()

    if (error) {
      console.error('Error inserting event')
      throw error
    }

    // Send notifications to all users about the new event
    try {
      const { NotificationTriggers } = await import('@/lib/notification-triggers')
      await NotificationTriggers.onEventCreated(data.id, data.title, created_by)
    } catch {
      console.error('Error sending event creation notifications')
    }

    return NextResponse.json(data)
  } catch {
    console.error('Error creating event')
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 })
  }
}
