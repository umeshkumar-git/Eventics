import sgMail from '@sendgrid/mail'

// Initialize SendGrid
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY
const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@eventics.vashu.in'

if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY)
}

export interface EmailData {
  to: string
  subject: string
  html: string
}

// Simple email sender
export async function sendEmail(data: EmailData): Promise<boolean> {
  if (!SENDGRID_API_KEY) {
    console.error('❌ SENDGRID_API_KEY not configured')
    return false
  }

  try {
    await sgMail.send({
      to: data.to,
      from: FROM_EMAIL,
      subject: data.subject,
      html: data.html
    })
    
    console.log(`✅ Email sent to ${data.to}`)
    return true
  } catch (error) {
    console.error(`❌ Email failed for ${data.to}:`, error)
    return false
  }
}

// Send multiple emails
export async function sendBulkEmails(emails: EmailData[]): Promise<number> {
  if (!SENDGRID_API_KEY) {
    console.error('❌ SENDGRID_API_KEY not configured')
    return 0
  }

  let successCount = 0
  
  // Send in batches of 10
  for (let i = 0; i < emails.length; i += 10) {
    const batch = emails.slice(i, i + 10)
    
    const results = await Promise.allSettled(
      batch.map(email => sendEmail(email))
    )
    
    successCount += results.filter(r => r.status === 'fulfilled' && r.value).length
    
    // Small delay between batches
    if (i + 10 < emails.length) {
      await new Promise(resolve => setTimeout(resolve, 100))
    }
  }
  
  console.log(`✅ Sent ${successCount}/${emails.length} emails`)
  return successCount
}

// Send certificate email with attachment
export async function sendCertificateEmail(
  email: string,
  eventTitle: string,
  certificateBuffer: Buffer
): Promise<boolean> {
  if (!SENDGRID_API_KEY) {
    console.error('❌ SENDGRID_API_KEY not configured')
    return false
  }

  try {
    await sgMail.send({
      to: email,
      from: FROM_EMAIL,
      subject: `🏆 Your Certificate: ${eventTitle}`,
      html: `
        <h2>🏆 Certificate Ready!</h2>
        <p>Your certificate for <strong>${eventTitle}</strong> is attached.</p>
        <p>Thank you for participating!</p>
      `,
      attachments: [
        {
          content: certificateBuffer.toString('base64'),
          filename: `${eventTitle}-certificate.pdf`,
          type: 'application/pdf',
          disposition: 'attachment'
        }
      ]
    })
    
    console.log(`✅ Certificate email sent to ${email}`)
    return true
  } catch (error) {
    console.error(`❌ Certificate email failed:`, error)
    return false
  }
}
