import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    // Get all events with posters
    const { data: events, error } = await supabase
      .from('events')
      .select('id, title, poster_url, poster_path')
      .not('poster_url', 'is', null)
      .order('created_at', { ascending: false })
      .limit(10)
    
    if (error) {
      return NextResponse.json({
        error: 'Failed to fetch events',
        details: error.message
      }, { status: 500 })
    }
    
    return NextResponse.json({
      success: true,
      count: events?.length || 0,
      events: events?.map(event => ({
        id: event.id,
        title: event.title,
        poster_url: event.poster_url,
        poster_path: event.poster_path,
        url_valid: event.poster_url?.startsWith('https://'),
        url_domain: event.poster_url ? new URL(event.poster_url).hostname : null
      })) || [],
      message: 'Events with posters'
    })
    
  } catch (error) {
    console.error('Debug event posters error:', error)
    return NextResponse.json({
      error: 'Debug failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}