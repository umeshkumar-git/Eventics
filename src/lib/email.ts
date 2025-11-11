import { Resend } from 'resend'

// Email configuration using Resend (serverless-friendly)
// Get your API key from: https://resend.com/api-keys
// Free tier: 3,000 emails/month, 100 emails/day
const RESEND_API_KEY = process.env.RESEND_API_KEY
// Use your verified domain email
// Set FROM_EMAIL in Vercel environment variables (e.g., noreply@yourdomain.com)
const FROM_EMAIL = process.env.FROM_EMAIL || 'onboarding@resend.dev'

// Initialize Resend
const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null

console.log('📧 Resend initialization:', {
  hasApiKey: !!RESEND_API_KEY,
  apiKeyPrefix: RESEND_API_KEY?.substring(0, 10),
  fromEmail: FROM_EMAIL,
  clientInitialized: !!resend
})

export interface EmailOptions {
  to: string
  subject: string
  html: string
  text?: string
}

export class EmailService {
  static async sendEmail(options: EmailOptions): Promise<boolean> {
    console.log(`\n========== SINGLE EMAIL SEND ==========`)
    console.log(`RESEND_API_KEY exists:`, !!RESEND_API_KEY)
    console.log(`RESEND_API_KEY value:`, RESEND_API_KEY ? `${RESEND_API_KEY.substring(0, 15)}...` : 'NOT SET')
    console.log(`Resend client initialized:`, !!resend)
    console.log(`FROM_EMAIL:`, FROM_EMAIL)
    console.log(`TO:`, options.to)
    console.log(`SUBJECT:`, options.subject)
    console.log(`=======================================\n`)
    
    if (!resend) {
      console.error('❌ CRITICAL: Resend client is NULL')
      console.error('❌ This means RESEND_API_KEY is not set in environment')
      console.error('❌ Check Vercel → Settings → Environment Variables')
      return false
    }

    try {
      console.log(`📧 Calling resend.emails.send()...`)
      console.log(`📧 Using API key: ${RESEND_API_KEY?.substring(0, 20)}...`)
      console.log(`📧 Resend client type:`, typeof resend)
      console.log(`📧 Resend.emails exists:`, !!(resend as any)?.emails)
      console.log(`📧 Resend.emails.send exists:`, typeof (resend as any)?.emails?.send)
      
      const payload = {
        from: `Eventics <${FROM_EMAIL}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text
      }
      
      console.log(`📧 Payload:`, JSON.stringify(payload, null, 2))
      
      // Use fetch with timeout
      console.log(`📧 Using direct fetch to Resend API...`)
      console.log(`📧 API endpoint: https://api.resend.com/emails`)
      
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 15000) // 15 second timeout
      
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${RESEND_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        })
        
        clearTimeout(timeoutId)
        
        console.log(`📧 Got response status: ${response.status}`)
        console.log(`📧 Response headers:`, JSON.stringify(Object.fromEntries(response.headers.entries())))
        
        const responseData = await response.json()
        console.log(`📧 Response data:`, JSON.stringify(responseData, null, 2))
        
        if (!response.ok) {
          console.error(`❌ Resend API error (${response.status}):`, responseData)
          return false
        }

        console.log(`✅ SUCCESS! Email sent`)
        console.log(`   Email ID: ${responseData.id}`)
        return true
      } catch (fetchError) {
        clearTimeout(timeoutId)
        if (fetchError instanceof Error && fetchError.name === 'AbortError') {
          console.error(`❌ Fetch timeout after 15 seconds`)
          console.error(`❌ This indicates network connectivity issues between Vercel and Resend`)
          console.error(`❌ Possible causes:`)
          console.error(`   - Vercel region blocking Resend API`)
          console.error(`   - Firewall/network restrictions`)
          console.error(`   - Resend API is down`)
        } else {
          console.error(`❌ Fetch error:`, fetchError)
        }
        throw fetchError
      }
    } catch (error) {
      console.error(`❌ EXCEPTION caught:`)
      console.error(error)
      if (error instanceof Error) {
        console.error(`   Message: ${error.message}`)
      }
      return false
    }
  }

  static async sendBulkEmails(emails: EmailOptions[]): Promise<number> {
    let successCount = 0
    
    console.log(`📧 ========== EMAIL SEND DEBUG ==========`)
    console.log(`📧 Total emails to send: ${emails.length}`)
    console.log(`📧 Resend configured:`, resend ? 'YES' : 'NO')
    console.log(`📧 RESEND_API_KEY:`, RESEND_API_KEY ? `SET (${RESEND_API_KEY.substring(0, 10)}...)` : 'NOT SET')
    console.log(`📧 FROM_EMAIL env var:`, process.env.FROM_EMAIL || 'NOT SET')
    console.log(`📧 FROM_EMAIL being used:`, FROM_EMAIL)
    console.log(`📧 Recipients:`, emails.map(e => e.to).join(', '))
    console.log(`📧 ======================================`)
    
    if (!resend) {
      console.error('❌ Cannot send emails - Resend not configured')
      console.error('❌ Set RESEND_API_KEY in Vercel environment variables')
      console.error('❌ Get your API key from: https://resend.com/api-keys')
      return 0
    }
    
    // NOTE: Without a verified domain, Resend will reject emails to other addresses
    // Verify a domain at: https://resend.com/domains
    console.log(`⚠️ If emails fail: Verify a domain at https://resend.com/domains`)
    
    // Resend free tier: 2 requests per second
    // Send emails one at a time with 600ms delay
    for (let i = 0; i < emails.length; i++) {
      const email = emails[i]
      console.log(`📧 Sending email ${i + 1}/${emails.length}`)
      
      const success = await this.sendEmail(email)
      if (success) {
        successCount++
      }
      
      // Wait 600ms between emails to respect 2 req/sec limit (with buffer)
      if (i < emails.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 600))
      }
    }
    
    const failedCount = emails.length - successCount
    if (failedCount > 0) {
      console.error(`⚠️ Email summary: ${successCount} sent, ${failedCount} failed`)
      console.error(`⚠️ If validation_error: Verify a domain at https://resend.com/domains`)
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
