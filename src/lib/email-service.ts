import sgMail from '@sendgrid/mail'
import { getEmailServiceConfig } from './env'

function getConfiguredSendGrid(): { fromEmail: string } | null {
  const { sendgridApiKey, fromEmail } = getEmailServiceConfig()
  if (!sendgridApiKey) {
    return null
  }
  sgMail.setApiKey(sendgridApiKey)
  return { fromEmail }
}

export interface EmailData {
  to: string
  subject: string
  html: string
}

// Simple email sender
export async function sendEmail(data: EmailData): Promise<boolean> {
  const config = getConfiguredSendGrid()
  if (!config) {
    return false
  }

  try {
    await sgMail.send({
      to: data.to,
      from: config.fromEmail,
      subject: data.subject,
      html: data.html
    })
    return true
  } catch {
    return false
  }
}

// Send multiple emails
export async function sendBulkEmails(emails: EmailData[]): Promise<number> {
  const config = getConfiguredSendGrid()
  if (!config) {
    return 0
  }

  let successCount = 0
  
  for (let i = 0; i < emails.length; i += 10) {
    const batch = emails.slice(i, i + 10)
    const results = await Promise.allSettled(batch.map(email => sendEmail(email)))
    successCount += results.filter(r => r.status === 'fulfilled' && r.value).length
    
    if (i + 10 < emails.length) {
      await new Promise(resolve => setTimeout(resolve, 100))
    }
  }
  
  return successCount
}

// Send certificate email with attachment
export async function sendCertificateEmail(
  email: string,
  eventTitle: string,
  certificateBuffer: Buffer
): Promise<boolean> {
  const config = getConfiguredSendGrid()
  if (!config) {
    return false
  }

  try {
    await sgMail.send({
      to: email,
      from: config.fromEmail,
      subject: `Your Certificate: ${eventTitle}`,
      html: `<h2>Certificate Ready!</h2><p>Your certificate for <strong>${eventTitle}</strong> is attached.</p>`,
      attachments: [{
        content: certificateBuffer.toString('base64'),
        filename: `${eventTitle}-certificate.pdf`,
        type: 'application/pdf',
        disposition: 'attachment'
      }]
    })
    return true
  } catch {
    return false
  }
}
