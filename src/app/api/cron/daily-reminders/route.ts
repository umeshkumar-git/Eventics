import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { NotificationTriggers } from '@/lib/notification-triggers'
import { getCronSecretToken } from '@/lib/env'

function timingSafeTokenMatch(provided: string, expected: string): boolean {
  const providedBuf = Buffer.from(provided, 'utf8')
  const expectedBuf = Buffer.from(expected, 'utf8')
  if (providedBuf.length !== expectedBuf.length) {
    return false
  }
  return crypto.timingSafeEqual(providedBuf, expectedBuf)
}

// This endpoint should be called daily by a cron job (e.g., Vercel Cron, GitHub Actions, or external service)
export async function POST(request: NextRequest) {
  try {
    const expectedToken = getCronSecretToken()
    if (!expectedToken) {
      console.error('CRON_SECRET_TOKEN is not configured')
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 })
    }

    const authHeader = request.headers.get('authorization')
    const bearerPrefix = 'Bearer '
    const providedToken = authHeader?.startsWith(bearerPrefix)
      ? authHeader.slice(bearerPrefix.length).trim()
      : ''

    if (!providedToken || !timingSafeTokenMatch(providedToken, expectedToken)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('Running daily reminder notifications...')

    // Send event reminders for tomorrow's events
    await NotificationTriggers.sendEventReminders()

    return NextResponse.json({
      success: true,
      message: 'Daily reminders sent successfully',
      timestamp: new Date().toISOString()
    })
  } catch {
    console.error('Error in daily reminders cron job')
    return NextResponse.json(
      { error: 'Failed to send daily reminders' },
      { status: 500 }
    )
  }
}

// Allow GET for health check purposes without exposing secret usage details
export async function GET() {
  return NextResponse.json({
    message: 'Daily reminders cron endpoint is active',
  })
}
