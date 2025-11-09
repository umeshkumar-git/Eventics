import { NextRequest, NextResponse } from 'next/server'
import { EmailService, EmailOptions } from '@/lib/email'

// Maximum runtime for this function
export const maxDuration = 60

// This endpoint handles email sending asynchronously
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { emails } = body as { emails: EmailOptions[] }

    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return NextResponse.json(
        { error: 'Invalid email data' },
        { status: 400 }
      )
    }

    console.log(`📧 Email API: Queuing ${emails.length} emails via Resend`)

    // Immediately start sending in background without blocking
    // Use setImmediate or process.nextTick to ensure it runs after response
    if (typeof setImmediate !== 'undefined') {
      setImmediate(() => {
        EmailService.sendBulkEmails(emails)
          .then((count) => console.log(`✅ Sent ${count}/${emails.length} emails`))
          .catch((err) => console.error(`❌ Email error:`, err))
      })
    } else {
      // Fallback for environments without setImmediate
      Promise.resolve().then(() => {
        EmailService.sendBulkEmails(emails)
          .then((count) => console.log(`✅ Sent ${count}/${emails.length} emails`))
          .catch((err) => console.error(`❌ Email error:`, err))
      })
    }

    // Return immediately
    return NextResponse.json({
      success: true,
      queued: emails.length
    })

  } catch (error) {
    console.error('❌ Email API error:', error)
    return NextResponse.json(
      { error: 'Failed to queue emails' },
      { status: 500 }
    )
  }
}
