import { NextRequest, NextResponse } from 'next/server'
import { NotificationTriggers } from '@/lib/notification-triggers'

// This endpoint should be called daily by a cron job (e.g., Vercel Cron, GitHub Actions, or external service)
export async function POST(request: NextRequest) {
  try {
    // Verify the request is from cron-jobs.org or has the secret token
    const authHeader = request.headers.get('authorization')
    const expectedToken = process.env.CRON_SECRET_TOKEN
    
    // For cron-jobs.org, you can either:
    // 1. Set CRON_SECRET_TOKEN and include it in the cron job URL as ?token=YOUR_TOKEN
    // 2. Or use the Authorization header: Bearer YOUR_TOKEN
    const urlToken = new URL(request.url).searchParams.get('token')
    const hasValidToken = expectedToken && (
      authHeader === `Bearer ${expectedToken}` || 
      urlToken === expectedToken
    )
    
    if (expectedToken && !hasValidToken) {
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