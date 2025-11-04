import { NextRequest, NextResponse } from 'next/server'
import { NotificationTriggers } from '@/lib/notification-triggers'

// This endpoint should be called daily by a cron job (e.g., Vercel Cron, GitHub Actions, or external service)
export async function POST(request: NextRequest) {
  try {
    // Verify the request is from a trusted source (optional)
    const authHeader = request.headers.get('authorization')
    const expectedToken = process.env.CRON_SECRET_TOKEN
    
    if (expectedToken && authHeader !== `Bearer ${expectedToken}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('Running daily reminder notifications...')
    
    // Send event reminders for tomorrow's events
    await NotificationTriggers.sendEventReminders()
    
    // You can add more daily tasks here:
    // - Clean up old notifications
    // - Send weekly summaries
    // - Check for events needing certificates
    
    return NextResponse.json({ 
      success: true, 
      message: 'Daily reminders sent successfully',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error in daily reminders cron job:', error)
    return NextResponse.json({ 
      error: 'Failed to send daily reminders',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

// Allow GET for testing purposes
export async function GET() {
  return NextResponse.json({ 
    message: 'Daily reminders cron endpoint is active',
    usage: 'POST to this endpoint daily to send event reminders'
  })
}