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

    console.log(`📧 Email API: Received ${emails.length} emails to send`)
    console.log(`📧 Email API: Starting background send process...`)

    // Send emails immediately and wait for completion
    // This ensures we can see the results in logs
    try {
      const count = await EmailService.sendBulkEmails(emails)
      console.log(`✅ Email API: Completed - ${count}/${emails.length} emails sent`)
    } catch (err) {
      console.error(`❌ Email API: Error during send:`, err)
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
