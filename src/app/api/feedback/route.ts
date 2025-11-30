import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Use service role key to bypass RLS for server-side operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// POST - Submit feedback
export async function POST(request: NextRequest) {
  try {
    const { event_id, user_id, rating, comment } = await request.json()

    if (!event_id || !user_id || !rating) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 })
    }

    // Check if user is registered for the event (attendance check removed for flexibility)
    const { data: registration, error: regError } = await supabase
      .from('registrations')
      .select('id')
      .eq('event_id', event_id)
      .eq('user_id', user_id)
      .single()

    if (regError || !registration) {
      return NextResponse.json({ error: 'You must be registered for this event to submit feedback' }, { status: 403 })
    }

    // Check if feedback already exists
    const { data: existingFeedback } = await supabase
      .from('feedback')
      .select('id')
      .eq('event_id', event_id)
      .eq('user_id', user_id)
      .single()

    if (existingFeedback) {
      return NextResponse.json({ error: 'You have already submitted feedback for this event' }, { status: 400 })
    }

    // Insert feedback
    const { data, error } = await supabase
      .from('feedback')
      .insert({
        event_id,
        user_id,
        rating,
        comment: comment || null
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, feedback: data })
  } catch (error) {
    console.error('Error submitting feedback:', error)
    return NextResponse.json({ error: 'Failed to submit feedback' }, { status: 500 })
  }
}

// GET - Get feedback (for admin or user's own feedback)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const eventId = searchParams.get('event_id')
    const userId = searchParams.get('user_id')

    let query = supabase
      .from('feedback')
      .select(`
        *,
        profiles (full_name, email),
        events (title)
      `)
      .order('created_at', { ascending: false })

    if (eventId) {
      query = query.eq('event_id', eventId)
    }

    if (userId) {
      query = query.eq('user_id', userId)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({ feedback: data })
  } catch (error) {
    console.error('Error fetching feedback:', error)
    return NextResponse.json({ error: 'Failed to fetch feedback' }, { status: 500 })
  }
}
