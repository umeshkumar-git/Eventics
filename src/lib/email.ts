import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransporter({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
})

export async function sendRegistrationEmail(
  to: string,
  eventTitle: string,
  qrCode: string
) {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to,
    subject: `Registration Confirmed: ${eventTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Event Registration Confirmed</h2>
        <p>You have successfully registered for <strong>${eventTitle}</strong>.</p>
        <p>Please save this QR code and present it at the event entrance:</p>
        <div style="text-align: center; margin: 20px 0;">
          <img src="${qrCode}" alt="QR Code" style="max-width: 300px;" />
        </div>
        <p>Thank you for registering!</p>
        <p>Best regards,<br>Eventics Team</p>
      </div>
    `,
  }

  await transporter.sendMail(mailOptions)
}

export async function sendCertificateEmail(
  to: string,
  eventTitle: string,
  certificateBuffer: Buffer
) {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to,
    subject: `Certificate: ${eventTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Event Certificate</h2>
        <p>Congratulations! You have successfully completed <strong>${eventTitle}</strong>.</p>
        <p>Please find your certificate attached to this email.</p>
        <p>Thank you for participating!</p>
        <p>Best regards,<br>Eventics Team</p>
      </div>
    `,
    attachments: [
      {
        filename: `${eventTitle}-certificate.pdf`,
        content: certificateBuffer,
        contentType: 'application/pdf',
      },
    ],
  }

  await transporter.sendMail(mailOptions)
}