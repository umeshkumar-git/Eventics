import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth-server'
import { NotificationTriggers } from '@/lib/notification-triggers'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params
    const body = await request.json()

    // Whitelist allowed update fields to prevent mass-assignment
    const updates: Record<string, unknown> = {}
    if (typeof body.title === 'string') updates.title = body.title
    if (typeof body.description === 'string') updates.description = body.description
    if (typeof body.date === 'string') updates.date = body.date
    if (typeof body.time === 'string') updates.time = body.time
    if (typeof body.location === 'string') updates.location = body.location
    if (typeof body.max_participants === 'number') updates.max_participants = body.max_participants

    // Get the original event data to compare changes
    const { data: originalEvent, error: fetchError } = await supabaseAdmin
      .from('events')
      .select('*')
      .eq('id', id)
      .single()

    if (fetchError || !originalEvent) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    // Update the event using admin client to bypass RLS
    const { data: updatedEvent, error: updateError } = await supabaseAdmin
      .from('events')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (updateError || !updatedEvent) {
      console.error('Error updating event')
      return NextResponse.json({ error: 'Failed to update event' }, { status: 500 })
    }

    // Detect what changed and send notifications
    const changes: string[] = []
    if (originalEvent.date !== updatedEvent.date) {
      changes.push(`Date changed to ${new Date(updatedEvent.date).toLocaleDateString()}`)
    }
    if (originalEvent.time !== updatedEvent.time) {
      changes.push(`Time changed to ${updatedEvent.time}`)
    }
    if (originalEvent.location !== updatedEvent.location) {
      changes.push(`Location changed to ${updatedEvent.location}`)
    }
    if (originalEvent.title !== updatedEvent.title) {
      changes.push(`Title changed to "${updatedEvent.title}"`)
    }

    // Send notifications if there are significant changes
    if (changes.length > 0) {
      try {
        await NotificationTriggers.onEventUpdated(
          id,
          updatedEvent.title,
          changes,
          updatedEvent.created_by
        )
      } catch {
        console.error('Error sending event update notifications')
      }
    }

    return NextResponse.json(updatedEvent)
  } catch {
    console.error('Error updating event')
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params

    // Get event details before deletion for notifications
    const { data: event, error: fetchError } = await supabaseAdmin
      .from('events')
      .select('title, created_by')
      .eq('id', id)
      .single()

    if (fetchError || !event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    // Send cancellation notifications BEFORE deleting the event
    try {
      await NotificationTriggers.onEventCancelled(id, event.title)
    } catch {
      console.error('Error sending event cancellation notifications')
    }

    // Delete the event using admin client (cascade will delete registrations)
    const { error: deleteError } = await supabaseAdmin
      .from('events')
      .delete()
      .eq('id', id)

    if (deleteError) {
      console.error('Error deleting event')
      return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch {
    console.error('Error deleting event')
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
