import nodemailer from 'nodemailer'
import type SMTPTransport from 'nodemailer/lib/smtp-transport'

// Email configuration
// NOTE: Gmail SMTP may have connection issues in Vercel serverless environment
// If emails consistently fail with "ETIMEDOUT" or "Greeting never received",
// consider using a transactional email service like:
// - Resend (resend.com) - Recommended for Next.js
// - SendGrid (sendgrid.com)
// - Postmark (postmarkapp.com)
// - AWS SES (aws.amazon.com/ses)

const EMAIL_USER = process.env.GMAIL_USER
const EMAIL_PASS = process.env.GMAIL_APP_PASSWORD

// Create a fresh transporter for each request (serverless-friendly)
function getTransporter() {
  if (!EMAIL_USER || !EMAIL_PASS) {
    console.error('❌ Email credentials not configured')
    console.error(`GMAIL_USER: ${EMAIL_USER ? 'SET' : 'NOT SET'}`)
    console.error(`GMAIL_APP_PASSWORD: ${EMAIL_PASS ? 'SET' : 'NOT SET'}`)
    return null
  }

  console.log(`📧 Creating email transporter for ${EMAIL_USER}`)

  // Try port 465 with SSL - sometimes more reliable
  const options: SMTPTransport.Options = {
    host: 'smtp.gmail.com',
    port: 465,
    secure: true, // Use SSL
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
    tls: {
      rejectUnauthorized: false, // Less strict for serverless
      minVersion: 'TLSv1.2'
    }
  }
  
  return nodemailer.createTransport(options)
}

export interface EmailOptions {
  to: string
  subject: string
  html: string
  text?: string
}

export class EmailService {
  static async sendEmail(options: EmailOptions): Promise<boolean> {
    const transport = getTransporter()
    if (!transport) {
      console.error('❌ Email transporter not available')
      return false
    }

    try {
      const mailOptions = {
        from: `Eventics <${EMAIL_USER}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || options.html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
      }

      console.log(`📧 Sending email to ${options.to}...`)
      
      // Send with aggressive timeout
      const sendPromise = transport.sendMail(mailOptions)
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Email timeout')), 15000) // 15 second timeout
      )
      
      await Promise.race([sendPromise, timeoutPromise])
      console.log(`✅ Email sent to ${options.to}`)
      
      // Close connection
      transport.close()
      
      return true
    } catch (error) {
      console.error(`❌ Email failed for ${options.to}:`, error instanceof Error ? error.message : String(error))
      
      // Always close connection
      try {
        transport.close()
      } catch {
        // Ignore close errors
      }
      
      return false
    }
  }

  static async sendBulkEmails(emails: EmailOptions[]): Promise<number> {
    let successCount = 0
    
    console.log(`📧 Starting bulk email send: ${emails.length} emails`)
    console.log(`📧 SMTP: smtp.gmail.com:465 (SSL)`)
    
    if (!EMAIL_USER || !EMAIL_PASS) {
      console.error('❌ Cannot send emails - credentials not configured')
      return 0
    }
    
    // Send emails in smaller parallel batches
    const batchSize = 3
    for (let i = 0; i < emails.length; i += batchSize) {
      const batch = emails.slice(i, i + batchSize)
      const batchNum = Math.floor(i / batchSize) + 1
      const totalBatches = Math.ceil(emails.length / batchSize)
      
      console.log(`📧 Batch ${batchNum}/${totalBatches}: Sending ${batch.length} emails`)
      
      // Send batch in parallel with timeout
      const results = await Promise.allSettled(
        batch.map(email => this.sendEmail(email))
      )
      
      const batchSuccess = results.filter(r => r.status === 'fulfilled' && r.value).length
      const batchFailed = batch.length - batchSuccess
      successCount += batchSuccess
      
      if (batchFailed > 0) {
        console.warn(`⚠️ Batch ${batchNum}: ${batchSuccess} sent, ${batchFailed} failed`)
      } else {
        console.log(`✅ Batch ${batchNum}: All ${batchSuccess} emails sent`)
      }
      
      // Delay between batches
      if (i + batchSize < emails.length) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    }
    
    const failedCount = emails.length - successCount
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
    const transport = getTransporter()
    if (!transport) {
      console.error('❌ Email transporter not available')
      return false
    }

    const template = EmailTemplates.certificateReady('Participant', eventTitle)

    const mailOptions = {
      from: `Eventics <${EMAIL_USER}>`,
      to: email,
      subject: template.subject,
      html: template.html,
      attachments: [
        {
          filename: `${eventTitle}-certificate.pdf`,
          content: certificateBuffer,
          contentType: 'application/pdf',
        },
      ],
    }

    await transport.sendMail(mailOptions)
    console.log(`✅ Certificate email sent to ${email}`)
    return true
  } catch (error) {
    console.error('❌ Error sending certificate email:', error)
    return false
  }
}
