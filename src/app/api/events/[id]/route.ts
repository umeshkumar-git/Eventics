import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { NotificationTriggers } from '@/lib/notification-triggers'
import { getCurrentUser, getUserProfile } from '@/lib/auth'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const profile = await getUserProfile(user.id)
    if (profile.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { id } = await params
    const updates = await request.json()

    // Get the original event data to compare changes
    const { data: originalEvent, error: fetchError } = await supabase
      .from('events')
      .select('*')
      .eq('id', id)
      .single()

    if (fetchError) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    // Update the event
    const { data: updatedEvent, error: updateError } = await supabase
      .from('events')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (updateError) {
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
      } catch (notificationError) {
        console.error('Error sending update notifications:', notificationError)
        // Don't fail the update if notifications fail
      }
    }

    return NextResponse.json(updatedEvent)
  } catch (error) {
    console.error('Error updating event:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const profile = await getUserProfile(user.id)
    if (profile.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { id } = await params

    // Get event details before deletion for notifications
    const { data: event, error: fetchError } = await supabase
      .from('events')
      .select('title, created_by')
      .eq('id', id)
      .single()

    if (fetchError) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    // Send cancellation notifications BEFORE deleting the event
    // This ensures we can still query registrations
    try {
      await NotificationTriggers.onEventCancelled(id, event.title)
      console.log(`✅ Sent cancellation notifications for event: ${event.title}`)
    } catch (notificationError) {
      console.error('Error sending cancellation notifications:', notificationError)
      // Don't fail the deletion if notifications fail
    }

    // Delete the event (cascade will delete registrations)
    const { error: deleteError } = await supabase
      .from('events')
      .delete()
      .eq('id', id)

    if (deleteError) {
      return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting event:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}