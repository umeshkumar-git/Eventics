import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { StorageService } from '@/lib/storage'

// TEMPORARY: Bypass authentication for testing
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    console.log('=== Poster Upload Test (No Auth) ===')
    
    const { id: eventId } = await params
    const formData = await request.formData()
    const file = formData.get('poster') as File

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    console.log('File received:', file.name, file.size)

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

    console.log('Event found:', event.id)

    // Upload new poster
    const { url, path } = await StorageService.updatePoster(file, eventId, event.poster_path || undefined)

    console.log('Poster uploaded:', url)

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

    console.log('Database updated successfully')

    return NextResponse.json({
      success: true,
      poster_url: url,
      message: 'Poster uploaded successfully (test mode - no auth)'
    })

  } catch (error) {
    console.error('Error uploading poster:', error)
    return NextResponse.json(
      { error: 'Failed to upload poster', details: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    )
  }
}