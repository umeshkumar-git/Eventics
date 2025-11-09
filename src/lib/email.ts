import { Resend } from 'resend'

// Email configuration using Resend (serverless-friendly)
// Get your API key from: https://resend.com/api-keys
// Free tier: 3,000 emails/month, 100 emails/day
const RESEND_API_KEY = process.env.RESEND_API_KEY
// IMPORTANT: Must use onboarding@resend.dev for free tier
// Custom domains require verification
const FROM_EMAIL = 'onboarding@resend.dev'

const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null

export interface EmailOptions {
  to: string
  subject: string
  html: string
  text?: string
}

export class EmailService {
  static async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!resend) {
      console.error('❌ Resend not configured!')
      console.error('❌ RESEND_API_KEY:', RESEND_API_KEY ? 'SET' : 'NOT SET')
      console.error('❌ Please set RESEND_API_KEY in your environment variables')
      console.error('❌ Get your API key from: https://resend.com/api-keys')
      return false
    }

    try {
      console.log(`📧 Attempting to send email...`)
      console.log(`   To: ${options.to}`)
      console.log(`   From: Eventics <${FROM_EMAIL}>`)
      console.log(`   Subject: ${options.subject}`)
      
      const { data, error } = await resend.emails.send({
        from: `Eventics <${FROM_EMAIL}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text
      })

      if (error) {
        console.error(`❌ Resend API error:`, JSON.stringify(error, null, 2))
        
        // Check for specific error types
        if (error.message?.includes('429') || error.message?.includes('rate limit')) {
          console.error(`⚠️ RATE LIMIT: You've hit Resend's daily limit (100 emails/day)`)
          console.error(`⚠️ Wait 24 hours or upgrade at: https://resend.com/settings/billing`)
        }
        
        if (error.message?.includes('403') || error.message?.includes('forbidden')) {
          console.error(`⚠️ FORBIDDEN: Check your FROM_EMAIL is set to: onboarding@resend.dev`)
          console.error(`⚠️ Current FROM_EMAIL: ${FROM_EMAIL}`)
        }
        
        return false
      }

      console.log(`✅ Email sent successfully!`)
      console.log(`   Email ID: ${data?.id}`)
      console.log(`   To: ${options.to}`)
      return true
    } catch (error) {
      console.error(`❌ Exception while sending email:`)
      console.error(`   Error:`, error)
      if (error instanceof Error) {
        console.error(`   Message: ${error.message}`)
        console.error(`   Stack: ${error.stack}`)
      }
      return false
    }
  }

  static async sendBulkEmails(emails: EmailOptions[]): Promise<number> {
    let successCount = 0
    
    console.log(`📧 Starting bulk email send: ${emails.length} emails via Resend`)
    console.log(`📧 Resend configured:`, resend ? 'YES' : 'NO')
    console.log(`📧 From email:`, FROM_EMAIL)
    console.log(`📧 Rate limit: 2 requests/second - sending sequentially`)
    
    if (!resend) {
      console.error('❌ Cannot send emails - Resend not configured')
      console.error('❌ Set RESEND_API_KEY in Vercel environment variables')
      console.error('❌ Get your API key from: https://resend.com/api-keys')
      return 0
    }
    
    // IMPORTANT: Resend free tier can only send to verified email (github@vashu.in)
    // To send to all users, you need to verify a domain at resend.com/domains
    const VERIFIED_EMAIL = process.env.RESEND_VERIFIED_EMAIL || 'github@vashu.in'
    
    console.log(`⚠️ FREE TIER LIMITATION: Can only send to ${VERIFIED_EMAIL}`)
    console.log(`⚠️ To send to all users, verify a domain at: https://resend.com/domains`)
    
    // Filter to only send to verified email for now
    const filteredEmails = emails.filter(email => email.to === VERIFIED_EMAIL)
    
    if (filteredEmails.length === 0) {
      console.warn(`⚠️ No emails to send - none match verified email: ${VERIFIED_EMAIL}`)
      console.warn(`⚠️ Original recipients: ${emails.map(e => e.to).join(', ')}`)
      return 0
    }
    
    console.log(`📧 Sending to ${filteredEmails.length} verified recipients (filtered from ${emails.length})`)
    
    // Resend free tier: 2 requests per second
    // Send emails one at a time with 500ms delay (2 per second)
    for (let i = 0; i < filteredEmails.length; i++) {
      const email = filteredEmails[i]
      console.log(`📧 Sending email ${i + 1}/${filteredEmails.length}`)
      
      const success = await this.sendEmail(email)
      if (success) {
        successCount++
      }
      
      // Wait 600ms between emails to respect 2 req/sec limit (with buffer)
      if (i < filteredEmails.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 600))
      }
    }
    
    const failedCount = filteredEmails.length - successCount
    if (failedCount > 0) {
      console.error(`⚠️ Email summary: ${successCount} sent, ${failedCount} failed`)
    } else {
      console.log(`✅ All ${successCount} emails sent successfully`)
    }
    
    return successCount
  }

  // Queue emails via API endpoint for better reliability in serverless
  static async queueBulkEmails(emails: EmailOptions[]): Promise<boolean> {
    try {
      console.log(`📧 Queueing ${emails.length} emails via API...`)
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'https://eventics.vercel.app'}/api/send-emails`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ emails }),
      })

      if (!response.ok) {
        throw new Error(`Email API returned ${response.status}`)
      }

      const result = await response.json()
      console.log(`✅ Emails queued successfully:`, result)
      return true
    } catch (error) {
      console.error('❌ Error queueing emails:', error)
      // Fallback to direct sending if API fails
      console.log('📧 Falling back to direct email sending...')
      await this.sendBulkEmails(emails)
      return false
    }
  }
}

// Email Templates
export class EmailTemplates {
  static eventCreated(eventTitle: string, eventDate: string, eventTime: string, eventLocation: string) {
    return {
      subject: `🎉 New Event: ${eventTitle}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #000; color: #fff; padding: 20px; text-align: center; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 8px; margin-top: 20px; }
            .event-details { background: #fff; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .detail-row { margin: 10px 0; }
            .label { font-weight: bold; color: #666; }
            .button { display: inline-block; background: #000; color: #fff; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 New Event Available!</h1>
            </div>
            <div class="content">
              <h2>${eventTitle}</h2>
              <p>A new event is now open for registration. Don't miss out!</p>
              
              <div class="event-details">
                <div class="detail-row">
                  <span class="label">📅 Date:</span> ${eventDate}
                </div>
                <div class="detail-row">
                  <span class="label">🕐 Time:</span> ${eventTime}
                </div>
                <div class="detail-row">
                  <span class="label">📍 Location:</span> ${eventLocation}
                </div>
              </div>
              
              <p>Register now to secure your spot!</p>
              <a href="https://eventics.vercel.app/dashboard" class="button">View Event & Register</a>
            </div>
            <div class="footer">
              <p>You're receiving this email because you're registered on Eventics.</p>
              <p>© ${new Date().getFullYear()} Eventics. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    }
  }

  static registrationConfirmed(userName: string, eventTitle: string, eventDate: string, eventTime: string, eventLocation: string, qrCode: string) {
    return {
      subject: `✅ Registration Confirmed: ${eventTitle}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #000; color: #fff; padding: 20px; text-align: center; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 8px; margin-top: 20px; }
            .event-details { background: #fff; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .detail-row { margin: 10px 0; }
            .label { font-weight: bold; color: #666; }
            .qr-section { text-align: center; margin: 30px 0; padding: 20px; background: #fff; border-radius: 8px; }
            .qr-code { max-width: 200px; margin: 20px auto; }
            .button { display: inline-block; background: #000; color: #fff; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✅ Registration Confirmed!</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              <p>You're all set for <strong>${eventTitle}</strong>!</p>
              
              <div class="event-details">
                <div class="detail-row">
                  <span class="label">📅 Date:</span> ${eventDate}
                </div>
                <div class="detail-row">
                  <span class="label">🕐 Time:</span> ${eventTime}
                </div>
                <div class="detail-row">
                  <span class="label">📍 Location:</span> ${eventLocation}
                </div>
              </div>
              
              <div class="qr-section">
                <h3>Your QR Code</h3>
                <p>Show this QR code at the event for attendance verification:</p>
                <img src="${qrCode}" alt="QR Code" class="qr-code" />
                <p style="color: #666; font-size: 14px;">Save this email or take a screenshot of your QR code</p>
              </div>
              
              <a href="https://eventics.vercel.app/dashboard" class="button">View My Events</a>
            </div>
            <div class="footer">
              <p>See you at the event!</p>
              <p>© ${new Date().getFullYear()} Eventics. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    }
  }

  static eventReminder(userName: string, eventTitle: string, eventDate: string, eventTime: string, eventLocation: string) {
    return {
      subject: `⏰ Reminder: ${eventTitle} is Tomorrow!`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #000; color: #fff; padding: 20px; text-align: center; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 8px; margin-top: 20px; }
            .event-details { background: #fff; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .detail-row { margin: 10px 0; }
            .label { font-weight: bold; color: #666; }
            .reminder-box { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
            .button { display: inline-block; background: #000; color: #fff; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⏰ Event Reminder</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              
              <div class="reminder-box">
                <strong>Don't forget!</strong> Your event is coming up soon.
              </div>
              
              <h2>${eventTitle}</h2>
              
              <div class="event-details">
                <div class="detail-row">
                  <span class="label">📅 Date:</span> ${eventDate}
                </div>
                <div class="detail-row">
                  <span class="label">🕐 Time:</span> ${eventTime}
                </div>
                <div class="detail-row">
                  <span class="label">📍 Location:</span> ${eventLocation}
                </div>
              </div>
              
              <p><strong>Remember to bring your QR code for attendance verification!</strong></p>
              
              <a href="https://eventics.vercel.app/dashboard" class="button">View QR Code</a>
            </div>
            <div class="footer">
              <p>We look forward to seeing you!</p>
              <p>© ${new Date().getFullYear()} Eventics. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    }
  }

  static bulkNotification(title: string, message: string) {
    return {
      subject: `📢 ${title}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #000; color: #fff; padding: 20px; text-align: center; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 8px; margin-top: 20px; }
            .message-box { background: #fff; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .button { display: inline-block; background: #000; color: #fff; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📢 ${title}</h1>
            </div>
            <div class="content">
              <div class="message-box">
                <p>${message.replace(/\n/g, '<br>')}</p>
              </div>
              
              <a href="https://eventics.vercel.app/dashboard" class="button">Go to Dashboard</a>
            </div>
            <div class="footer">
              <p>© ${new Date().getFullYear()} Eventics. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    }
  }

  static eventUpdated(userName: string, eventTitle: string, changes: string, eventDate: string, eventTime: string, eventLocation: string) {
    return {
      subject: `📝 Event Updated: ${eventTitle}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #ff9800; color: #fff; padding: 20px; text-align: center; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 8px; margin-top: 20px; }
            .event-details { background: #fff; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .detail-row { margin: 10px 0; }
            .label { font-weight: bold; color: #666; }
            .changes-box { background: #fff3cd; border-left: 4px solid #ff9800; padding: 15px; margin: 20px 0; }
            .button { display: inline-block; background: #000; color: #fff; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📝 Event Updated</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              
              <div class="changes-box">
                <strong>Important Update!</strong><br>
                The event <strong>"${eventTitle}"</strong> has been updated.<br><br>
                <strong>Changes:</strong> ${changes}
              </div>
              
              <h3>Updated Event Details:</h3>
              <div class="event-details">
                <div class="detail-row">
                  <span class="label">📅 Date:</span> ${eventDate}
                </div>
                <div class="detail-row">
                  <span class="label">🕐 Time:</span> ${eventTime}
                </div>
                <div class="detail-row">
                  <span class="label">📍 Location:</span> ${eventLocation}
                </div>
              </div>
              
              <p>Please make note of these changes. We look forward to seeing you at the event!</p>
              
              <a href="https://eventics.vercel.app/dashboard" class="button">View Event Details</a>
            </div>
            <div class="footer">
              <p>If you have any questions, please contact us.</p>
              <p>© ${new Date().getFullYear()} Eventics. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    }
  }

  static eventCancelled(userName: string, eventTitle: string) {
    return {
      subject: `❌ Event Cancelled: ${eventTitle}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #dc3545; color: #fff; padding: 20px; text-align: center; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 8px; margin-top: 20px; }
            .cancel-box { background: #f8d7da; border-left: 4px solid #dc3545; padding: 15px; margin: 20px 0; color: #721c24; }
            .button { display: inline-block; background: #000; color: #fff; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>❌ Event Cancelled</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              
              <div class="cancel-box">
                <strong>We're sorry to inform you that the following event has been cancelled:</strong><br><br>
                <strong>"${eventTitle}"</strong>
              </div>
              
              <p>We apologize for any inconvenience this may cause. Your registration has been automatically cancelled, and no further action is required from you.</p>
              
              <p>We'll notify you if the event is rescheduled or if there are any new events you might be interested in.</p>
              
              <a href="https://eventics.vercel.app/dashboard" class="button">Browse Other Events</a>
            </div>
            <div class="footer">
              <p>Thank you for your understanding.</p>
              <p>© ${new Date().getFullYear()} Eventics. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    }
  }

  static certificateReady(userName: string, eventTitle: string) {
    return {
      subject: `🏆 Your Certificate is Ready: ${eventTitle}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #000; color: #fff; padding: 20px; text-align: center; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 8px; margin-top: 20px; }
            .certificate-box { background: #fff; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center; }
            .button { display: inline-block; background: #000; color: #fff; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🏆 Certificate Ready!</h1>
            </div>
            <div class="content">
              <p>Hi ${userName},</p>
              <p>Congratulations! Your certificate for <strong>${eventTitle}</strong> is attached to this email.</p>
              
              <div class="certificate-box">
                <h3>📜 Certificate of Participation</h3>
                <p>Your certificate is attached as a PDF file.</p>
                <p style="color: #666; font-size: 14px;">You can also download it from your dashboard anytime.</p>
              </div>
              
              <a href="https://eventics.vercel.app/dashboard" class="button">View Dashboard</a>
            </div>
            <div class="footer">
              <p>Thank you for participating!</p>
              <p>© ${new Date().getFullYear()} Eventics. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    }
  }
}

// Helper function to send certificate email with attachment
export async function sendCertificateEmail(
  email: string,
  eventTitle: string,
  certificateBuffer: Buffer
): Promise<boolean> {
  try {
    if (!resend) {
      console.error('❌ Resend not configured')
      return false
    }

    const template = EmailTemplates.certificateReady('Participant', eventTitle)

    const { data, error } = await resend.emails.send({
      from: `Eventics <${FROM_EMAIL}>`,
      to: email,
      subject: template.subject,
      html: template.html,
      attachments: [
        {
          filename: `${eventTitle}-certificate.pdf`,
          content: certificateBuffer,
        },
      ],
    })

    if (error) {
      console.error('❌ Error sending certificate email:', error)
      return false
    }

    console.log(`✅ Certificate email sent to ${email} (ID: ${data?.id})`)
    return true
  } catch (error) {
    console.error('❌ Error sending certificate email:', error)
    return false
  }
}
