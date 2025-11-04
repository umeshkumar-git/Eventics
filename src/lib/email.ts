import nodemailer from 'nodemailer'

// Validate email configuration
const validateEmailConfig = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('Email configuration missing. Please set EMAIL_USER and EMAIL_PASS environment variables.')
  }
}

const createTransporter = () => {
  validateEmailConfig()
  
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  })
}

const getEmailTemplate = (type: 'registration' | 'certificate' | 'verification') => {
  console.log('Generating email template for type:', type)
  const baseStyles = `
    <style>
      .email-container {
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        max-width: 600px;
        margin: 0 auto;
        background-color: #ffffff;
        border-radius: 8px;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        overflow: hidden;
      }
      .email-header {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 30px 20px;
        text-align: center;
      }
      .email-body {
        padding: 30px 20px;
        line-height: 1.6;
        color: #333333;
      }
      .email-footer {
        background-color: #f8f9fa;
        padding: 20px;
        text-align: center;
        color: #6c757d;
        font-size: 14px;
      }
      .qr-container {
        text-align: center;
        margin: 30px 0;
        padding: 20px;
        background-color: #f8f9fa;
        border-radius: 8px;
      }
      .button {
        display: inline-block;
        padding: 12px 24px;
        background-color: #667eea;
        color: white;
        text-decoration: none;
        border-radius: 6px;
        font-weight: bold;
        margin: 20px 0;
      }
      .highlight {
        background-color: #fff3cd;
        padding: 15px;
        border-left: 4px solid #ffc107;
        margin: 20px 0;
        border-radius: 4px;
      }
    </style>
  `

  return {
    registration: `
      ${baseStyles}
      <div class="email-container">
        <div class="email-header">
          <h1 style="margin: 0; font-size: 28px;">🎉 Registration Confirmed!</h1>
        </div>
        <div class="email-body">
          <h2 style="color: #667eea;">Welcome to {{eventTitle}}</h2>
          <p>Great news! Your registration has been confirmed. We're excited to have you join us.</p>
          
          <div class="highlight">
            <strong>Important:</strong> Please save the QR code below and bring it to the event for quick check-in.
          </div>

          <div class="qr-container">
            <h3 style="margin-top: 0;">Your Event QR Code</h3>
            <img src="{{qrCode}}" alt="Event QR Code" style="max-width: 250px; border: 2px solid #dee2e6; border-radius: 8px;" />
            <p style="margin-bottom: 0; font-size: 14px; color: #6c757d;">Present this code at the event entrance</p>
          </div>

          <h3>Event Details:</h3>
          <ul style="background-color: #f8f9fa; padding: 20px; border-radius: 6px;">
            <li><strong>Event:</strong> {{eventTitle}}</li>
            <li><strong>Date:</strong> {{eventDate}}</li>
            <li><strong>Time:</strong> {{eventTime}}</li>
            <li><strong>Location:</strong> {{eventLocation}}</li>
          </ul>

          <p>If you have any questions, please don't hesitate to contact us.</p>
        </div>
        <div class="email-footer">
          <p>This email was sent by Eventics Event Management System</p>
          <p>© 2024 Eventics. All rights reserved.</p>
        </div>
      </div>
    `,
    certificate: `
      ${baseStyles}
      <div class="email-container">
        <div class="email-header">
          <h1 style="margin: 0; font-size: 28px;">🏆 Congratulations!</h1>
        </div>
        <div class="email-body">
          <h2 style="color: #667eea;">Certificate of Completion</h2>
          <p>Congratulations on successfully completing <strong>{{eventTitle}}</strong>!</p>
          
          <div class="highlight">
            <strong>Achievement Unlocked:</strong> You have earned your certificate of completion.
          </div>

          <p>Your certificate is attached to this email as a PDF document. You can:</p>
          <ul>
            <li>Download and save it to your device</li>
            <li>Print it for your records</li>
            <li>Share it on professional networks</li>
          </ul>

          <p>Thank you for your participation and engagement throughout the event. We hope you found it valuable and informative.</p>
          
          <p>We look forward to seeing you at future events!</p>
        </div>
        <div class="email-footer">
          <p>This email was sent by Eventics Event Management System</p>
          <p>© 2024 Eventics. All rights reserved.</p>
        </div>
      </div>
    `,
    verification: `
      ${baseStyles}
      <div class="email-container">
        <div class="email-header">
          <h1 style="margin: 0; font-size: 28px;">✉️ Verify Your Email</h1>
        </div>
        <div class="email-body">
          <h2 style="color: #667eea;">Welcome to Eventics!</h2>
          <p>Thank you for signing up. To complete your registration, please verify your email address.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="{{verificationLink}}" class="button">Verify Email Address</a>
          </div>

          <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
          <p style="word-break: break-all; background-color: #f8f9fa; padding: 10px; border-radius: 4px; font-family: monospace;">{{verificationLink}}</p>

          <div class="highlight">
            <strong>Security Note:</strong> This link will expire in 24 hours for your security.
          </div>

          <p>If you didn't create an account with us, please ignore this email.</p>
        </div>
        <div class="email-footer">
          <p>This email was sent by Eventics Event Management System</p>
          <p>© 2024 Eventics. All rights reserved.</p>
        </div>
      </div>
    `
  }
}

export async function sendRegistrationEmail(
  to: string,
  eventTitle: string,
  qrCode: string,
  eventDetails?: {
    date: string
    time: string
    location: string
  }
) {
  try {
    const transporter = createTransporter()
    const template = getEmailTemplate('registration')

    const html = template.registration
      .replace(/{{eventTitle}}/g, eventTitle)
      .replace(/{{qrCode}}/g, qrCode)
      .replace(/{{eventDate}}/g, eventDetails?.date || 'TBD')
      .replace(/{{eventTime}}/g, eventDetails?.time || 'TBD')
      .replace(/{{eventLocation}}/g, eventDetails?.location || 'TBD')

    const mailOptions = {
      from: `"Eventics" <${process.env.EMAIL_USER}>`,
      to,
      subject: `🎉 Registration Confirmed: ${eventTitle}`,
      html,
    }

    await transporter.sendMail(mailOptions)
    console.log(`Registration email sent successfully to ${to}`)
  } catch (error) {
    console.error('Error sending registration email:', error)
    throw error
  }
}

export async function sendCertificateEmail(
  to: string,
  eventTitle: string,
  certificateBuffer: Buffer
) {
  try {
    const transporter = createTransporter()
    const template = getEmailTemplate('certificate')

    const html = template.certificate
      .replace(/{{eventTitle}}/g, eventTitle)

    const mailOptions = {
      from: `"Eventics" <${process.env.EMAIL_USER}>`,
      to,
      subject: `🏆 Certificate: ${eventTitle}`,
      html,
      attachments: [
        {
          filename: `${eventTitle}-certificate.pdf`,
          content: certificateBuffer,
          contentType: 'application/pdf',
        },
      ],
    }

    await transporter.sendMail(mailOptions)
    console.log(`Certificate email sent successfully to ${to}`)
  } catch (error) {
    console.error('Error sending certificate email:', error)
    throw error
  }
}

export async function sendVerificationEmail(
  to: string,
  verificationLink: string
) {
  try {
    const transporter = createTransporter()
    const template = getEmailTemplate('verification')

    const html = template.verification
      .replace(/{{verificationLink}}/g, verificationLink)

    const mailOptions = {
      from: `"Eventics" <${process.env.EMAIL_USER}>`,
      to,
      subject: '✉️ Verify Your Email - Eventics',
      html,
    }

    await transporter.sendMail(mailOptions)
    console.log(`Verification email sent successfully to ${to}`)
  } catch (error) {
    console.error('Error sending verification email:', error)
    throw error
  }
}