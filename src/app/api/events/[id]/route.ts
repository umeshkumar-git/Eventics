import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { NotificationTriggers } from '@/lib/notification-triggers'
import { requireAdmin } from '@/lib/auth-server'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication and admin role
    const authResult = await requireAdmin(request)
    
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    if (!supabaseAdmin) {
      console.error('Supabase admin client not configured')
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      )
    }

    const { id } = await params
    const updates = await request.json()

    console.log('🔄 Updating event:', id)
    console.log('Updates:', updates)

    // Get the original event data to compare changes
    const { data: originalEvent, error: fetchError } = await supabaseAdmin
      .from('events')
      .select('*')
      .eq('id', id)
      .single()

    if (fetchError) {
      console.error('Error fetching original event:', fetchError)
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    // Update the event
    const { data: updatedEvent, error: updateError } = await supabaseAdmin
      .from('events')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (updateError) {
      console.error('Error updating event:', updateError)
      return NextResponse.json({ error: 'Failed to update event' }, { status: 500 })
    }

    console.log('✅ Event updated successfully')

    // Detect what changed and send notifications
    console.log('🔍 Comparing events for changes...')
    console.log('Original:', { date: originalEvent.date, time: originalEvent.time, location: originalEvent.location, title: originalEvent.title })
    console.log('Updated:', { date: updatedEvent.date, time: updatedEvent.time, location: updatedEvent.location, title: updatedEvent.title })
    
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

    console.log('📋 Detected changes:', changes)

    // Send notifications if there are significant changes
    if (changes.length > 0) {
      console.log('📧 Triggering notification for', changes.length, 'changes')
      try {
        await NotificationTriggers.onEventUpdated(
          id,
          updatedEvent.title,
          changes,
          updatedEvent.created_by
        )
        console.log('✅ Notification trigger completed')
      } catch (notificationError) {
        console.error('❌ Error sending update notifications:', notificationError)
        // Don't fail the update if notifications fail
      }
    } else {
      console.log('ℹ️ No significant changes detected, skipping notifications')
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
    // Check authentication and admin role
    const authResult = await requireAdmin(request)
    
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    if (!supabaseAdmin) {
      console.error('Supabase admin client not configured')
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      )
    }

    const { id } = await params

    console.log('🗑️ Deleting event:', id)

    // Get event details before deletion for notifications
    const { data: event, error: fetchError } = await supabaseAdmin
      .from('events')
      .select('title, created_by')
      .eq('id', id)
      .single()

    if (fetchError) {
      console.error('Error fetching event:', fetchError)
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    console.log('Event to delete:', event.title)

    // Send cancellation notifications BEFORE deleting (so we can still get registrations)
    try {
      console.log('📧 Sending cancellation notifications...')
      await NotificationTriggers.onEventCancelled(id, event.title)
      console.log('✅ Cancellation notifications sent')
    } catch (notificationError) {
      console.error('❌ Error sending cancellation notifications:', notificationError)
      // Don't fail the deletion if notifications fail
    }

    // Delete the event
    const { error: deleteError } = await supabaseAdmin
      .from('events')
      .delete()
      .eq('id', id)

    if (deleteError) {
      console.error('Error deleting event:', deleteError)
      return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 })
    }

    console.log('✅ Event deleted successfully')

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('❌ Error deleting event:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}