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

// Keep all the email templates from the original file...
export { EmailTemplates, sendCertificateEmail } from './email'
