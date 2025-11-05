import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  try {
    // Test basic database connection without authentication
    const { data: events, error } = await supabase
      .from('events')
      .select('id, title, poster_url')
      .limit(3)

    if (error) {
      return NextResponse.json({
        error: 'Database connection failed',
        details: error.message
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Basic database connection works',
      eventsCount: events?.length || 0,
      events: events || [],
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    return NextResponse.json({
      error: 'Test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}