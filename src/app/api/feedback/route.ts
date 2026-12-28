import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

// POST - Submit feedback
export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAuth(request)
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const supabaseAdmin = getSupabaseAdmin()
    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 })
    }

    const { event_id, rating, comment } = await request.json()
    const user_id = authResult.user.id

    if (!event_id || rating === undefined || rating === null) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (typeof rating !== 'number' || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 })
    }

    // Check if user is registered for the event
    const { data: registration, error: regError } = await supabaseAdmin
      .from('registrations')
      .select('id')
      .eq('event_id', event_id)
      .eq('user_id', user_id)
      .single()

    if (regError || !registration) {
      return NextResponse.json({ error: 'You must be registered for this event to submit feedback' }, { status: 403 })
    }

    // Check if feedback already exists
    const { data: existingFeedback } = await supabaseAdmin
      .from('feedback')
      .select('id')
      .eq('event_id', event_id)
      .eq('user_id', user_id)
      .single()

    if (existingFeedback) {
      return NextResponse.json({ error: 'You have already submitted feedback for this event' }, { status: 400 })
    }

    // Insert feedback
    const { data, error } = await supabaseAdmin
      .from('feedback')
      .insert({
        event_id,
        user_id,
        rating,
        comment: typeof comment === 'string' && comment.trim() ? comment.trim() : null
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, feedback: data })
  } catch {
    console.error('Error submitting feedback')
    return NextResponse.json({ error: 'Failed to submit feedback' }, { status: 500 })
  }
}

// GET - Get feedback (admins can view all/filtered; regular users only their own)
export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAuth(request)
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const supabaseAdmin = getSupabaseAdmin()
    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 })
    }

    const { searchParams } = new URL(request.url)
    const eventId = searchParams.get('event_id')
    const requestedUserId = searchParams.get('user_id')

    const isAdmin = authResult.profile.role === 'admin'
    const scopedUserId = isAdmin ? requestedUserId : authResult.user.id

    let query = supabaseAdmin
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

    if (scopedUserId) {
      query = query.eq('user_id', scopedUserId)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({ feedback: data })
  } catch {
    console.error('Error fetching feedback')
    return NextResponse.json({ error: 'Failed to fetch feedback' }, { status: 500 })
  }
}
