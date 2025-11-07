import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { StorageService } from '@/lib/storage'
import { requireAdminAuth } from '@/lib/auth-api'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication and admin role
    const authResult = await requireAdminAuth(request)
    
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }
    
    const { user } = authResult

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

    // Check if event exists using authenticated client
    const { data: event, error: eventError } = await authResult.supabase
      .from('events')
      .select('id, poster_path')
      .eq('id', eventId)
      .single()

    if (eventError || !event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    // Upload new poster using the authenticated client
    const { url, path } = await StorageService.updatePoster(
      file, 
      eventId, 
      event.poster_path || undefined,
      authResult.supabase // Pass the authenticated client
    )

    // Update event with poster info using authenticated client
    const { error: updateError } = await authResult.supabase
      .from('events')
      .update({
        poster_url: url,
        poster_path: path,
        updated_at: new Date().toISOString()
      })
      .eq('id', eventId)

    if (updateError) {
      // If database update fails, clean up uploaded file
      await StorageService.deletePoster(path, authResult.supabase)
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
    const authResult = await requireAdminAuth(request)
    
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    const { id: eventId } = await params

    // Get event with poster info using authenticated client
    const { data: event, error: eventError } = await authResult.supabase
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

    // Delete from storage using authenticated client
    await StorageService.deletePoster(event.poster_path, authResult.supabase)

    // Update event to remove poster info using authenticated client
    const { error: updateError } = await authResult.supabase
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