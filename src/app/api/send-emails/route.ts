import { NextRequest, NextResponse } from 'next/server'
import { EmailService, EmailOptions } from '@/lib/email'

// Maximum runtime for this function (Vercel limit is 60s for hobby plan)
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

    console.log(`📧 Email API: Received request to send ${emails.length} emails`)
    console.log(`📧 Email credentials configured: ${process.env.GMAIL_USER ? 'YES' : 'NO'}`)

    // For small batches, send synchronously to ensure delivery
    if (emails.length <= 10) {
      console.log(`📧 Small batch detected, sending synchronously...`)
      const successCount = await EmailService.sendBulkEmails(emails)
      
      return NextResponse.json({
        success: true,
        message: `Sent ${successCount}/${emails.length} emails`,
        sent: successCount,
        total: emails.length
      })
    }

    // For large batches, send asynchronously
    console.log(`📧 Large batch detected, sending asynchronously...`)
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
