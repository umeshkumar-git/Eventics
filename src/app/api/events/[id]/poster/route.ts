import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { StorageService } from '@/lib/storage'
import { getCurrentUser } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication and admin role
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { id: eventId } = await params
    const formData = await request.formData()
    const file = formData.get('poster') as File

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Validate file
    const validation = StorageService.validateImageFile(file)
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    // Check if event exists
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('id, poster_path')
      .eq('id', eventId)
      .single()

    if (eventError || !event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    // Upload new poster
    const { url, path } = await StorageService.updatePoster(file, eventId, event.poster_path || undefined)

    // Update event with poster info
    const { error: updateError } = await supabase
      .from('events')
      .update({
        poster_url: url,
        poster_path: path,
        updated_at: new Date().toISOString()
      })
      .eq('id', eventId)

    if (updateError) {
      // If database update fails, clean up uploaded file
      await StorageService.deletePoster(path)
      throw updateError
    }

    return NextResponse.json({
      success: true,
      poster_url: url,
      message: 'Poster uploaded successfully'
    })

  } catch (error) {
    console.error('Error uploading poster:', error)
    return NextResponse.json(
      { error: 'Failed to upload poster' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication and admin role
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { id: eventId } = await params

    // Get event with poster info
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('id, poster_path')
      .eq('id', eventId)
      .single()

    if (eventError || !event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    if (!event.poster_path) {
      return NextResponse.json({ error: 'No poster to delete' }, { status: 400 })
    }

    // Delete from storage
    await StorageService.deletePoster(event.poster_path)

    // Update event to remove poster info
    const { error: updateError } = await supabase
      .from('events')
      .update({
        poster_url: null,
        poster_path: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', eventId)

    if (updateError) {
      throw updateError
    }

    return NextResponse.json({
      success: true,
      message: 'Poster deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting poster:', error)
    return NextResponse.json(
      { error: 'Failed to delete poster' },
      { status: 500 }
    )
  }
}