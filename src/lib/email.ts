import sgMail from '@sendgrid/mail'

// Email configuration using SendGrid (works reliably with Vercel)
// Get your API key from: https://app.sendgrid.com/settings/api_keys
// Free tier: 100 emails/day
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY
const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@eventics.vashu.in'

// Initialize SendGrid
if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY)
  console.log('📧 SendGrid initialized successfully')
  console.log('📧 FROM_EMAIL:', FROM_EMAIL)
} else {
  console.error('❌ SENDGRID_API_KEY not set')
}

export interface EmailOptions {
  to: string
  subject: string
  html: string
  text?: string
}

export class EmailService {
  static async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!SENDGRID_API_KEY) {
      console.error('❌ SENDGRID_API_KEY not set')
      return false
    }

    try {
      console.log(`📧 Sending email via SendGrid to: ${options.to}`)
      
      const msg = {
        to: options.to,
        from: FROM_EMAIL,
        subject: options.subject,
        html: options.html,
        text: options.text || options.html.replace(/<[^>]*>/g, '')
      }

      await sgMail.send(msg)
      
      console.log(`✅ Email sent successfully to ${options.to}`)
      return true
    } catch (error) {
      console.error(`❌ SendGrid error:`, error)
      if (error instanceof Error) {
        console.error(`   Message: ${error.message}`)
      }
      return false
    }
  }

  static async sendBulkEmails(emails: EmailOptions[]): Promise<number> {
    let successCount = 0
    
    console.log(`📧 Starting bulk email send: ${emails.length} emails via SendGrid`)
    
    if (!SENDGRID_API_KEY) {
      console.error('❌ Cannot send emails - SendGrid not configured')
      return 0
    }
    
    // SendGrid can handle parallel requests well
    const batchSize = 10
    for (let i = 0; i < emails.length; i += batchSize) {
      const batch = emails.slice(i, i + batchSize)
      console.log(`📧 Sending batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(emails.length / batchSize)}`)
      
      const results = await Promise.allSettled(
        batch.map(email => this.sendEmail(email))
      )
      
      const batchSuccess = results.filter(r => r.status === 'fulfilled' && r.value).length
      successCount += batchSuccess
      
      console.log(`✅ Batch complete: ${batchSuccess}/${batch.length} sent`)
      
      // Small delay between batches
      if (i + batchSize < emails.length) {
        await new Promise(resolve => setTimeout(resolve, 100))
      }
    }
    
    console.log(`✅ Bulk email complete: Sent ${successCount}/${emails.length} emails successfully`)
    return successCount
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
    if (!SENDGRID_API_KEY) {
      console.error('❌ SendGrid not configured')
      return false
    }

    const template = EmailTemplates.certificateReady('Participant', eventTitle)

    await sgMail.send({
      to: email,
      from: FROM_EMAIL,
      subject: template.subject,
      html: template.html,
      attachments: [
        {
          filename: `${eventTitle}-certificate.pdf`,
          content: certificateBuffer.toString('base64'),
          type: 'application/pdf',
          disposition: 'attachment'
        },
      ],
    })

    console.log(`✅ Certificate email sent to ${email}`)
    return true
  } catch (error) {
    console.error('❌ Error sending certificate email:', error)
    return false
  }
}
