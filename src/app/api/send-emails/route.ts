import { NextRequest, NextResponse } from 'next/server'
import { EmailService, EmailOptions } from '@/lib/email'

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

    console.log(`📧 Email API: Received request to send ${emails.length} emails`)

    // Send emails asynchronously - don't wait for completion
    // This allows the API to return quickly while emails are sent in background
    EmailService.sendBulkEmails(emails)
      .then((successCount) => {
        console.log(`✅ Email API: Completed sending ${successCount}/${emails.length} emails`)
      })
      .catch((error) => {
        console.error('❌ Email API: Error in background email sending:', error)
      })

    // Return immediately to avoid timeout
    return NextResponse.json({
      success: true,
      message: `Email sending initiated for ${emails.length} recipients`,
      queued: emails.length
    })

  } catch (error) {
    console.error('❌ Email API: Error processing request:', error)
    return NextResponse.json(
      { error: 'Failed to process email request' },
      { status: 500 }
    )
  }
}
