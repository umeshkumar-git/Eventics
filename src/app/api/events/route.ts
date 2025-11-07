import { NextRequest, NextResponse } from 'next/server'
import { supabase, supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('date', { ascending: true })

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error fetching events:', error)
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!supabaseAdmin) {
      console.error('Supabase admin client not configured')
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      )
    }

    const body = await request.json()
    const { title, description, date, time, location, max_participants, created_by } = body

    // Use admin client to bypass RLS for event creation
    const { data, error } = await supabaseAdmin
      .from('events')
      .insert({
        title,
        description,
        date,
        time,
        location,
        max_participants,
        created_by
      })
      .select()
      .single()

    if (error) {
      console.error('Error inserting event:', error)
      throw error
    }

    // Send notifications to all users about the new event
    try {
      console.log('🔔 Attempting to send event creation notifications...')
      console.log('Event ID:', data.id)
      console.log('Event Title:', data.title)
      console.log('Created By:', created_by)
      
      const { NotificationTriggers } = await import('@/lib/notification-triggers')
      await NotificationTriggers.onEventCreated(data.id, data.title, created_by)
      
      console.log('✅ Event creation notification trigger completed')
    } catch (notificationError) {
      console.error('❌ Error sending event creation notifications:', notificationError)
      // Don't fail the event creation if notifications fail
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error creating event:', error)
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 })
  }
}