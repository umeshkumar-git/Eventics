interface CertificateData {
  participantName: string
  eventTitle: string
  eventDate: string
  eventLocation?: string
  certificateId?: string
}

export async function generateCertificate(data: CertificateData): Promise<Buffer> {
  const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib')
  
  // Create a new PDF document
  const pdfDoc = await PDFDocument.create()
  
  // Add a page (A4 landscape: 842 x 595 points)
  const page = pdfDoc.addPage([842, 595])
  
  // Embed fonts
  const timesRomanFont = await pdfDoc.embedFont(StandardFonts.TimesRoman)
  const timesRomanBoldFont = await pdfDoc.embedFont(StandardFonts.TimesRomanBold)
  const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica)
  
  const { width, height } = page.getSize()
  
  // Colors
  const blue = rgb(0.15, 0.25, 0.69) // #2563eb
  const lightBlue = rgb(0.38, 0.65, 0.98) // #60a5fa
  const gray = rgb(0.42, 0.45, 0.50) // #6b7280
  const darkGray = rgb(0.12, 0.16, 0.22) // #1f2937

  // Draw borders
  page.drawRectangle({
    x: 40,
    y: 40,
    width: width - 80,
    height: height - 80,
    borderColor: blue,
    borderWidth: 3,
  })
  
  page.drawRectangle({
    x: 50,
    y: 50,
    width: width - 100,
    height: height - 100,
    borderColor: lightBlue,
    borderWidth: 1,
  })
  
  // Title
  page.drawText('CERTIFICATE OF ATTENDANCE', {
    x: width / 2 - 280,
    y: height - 120,
    size: 36,
    font: timesRomanBoldFont,
    color: blue,
  })
  
  // Subtitle
  page.drawText('This is proudly presented to', {
    x: width / 2 - 120,
    y: height - 180,
    size: 14,
    font: helveticaFont,
    color: gray,
  })
  
  // Participant name
  const nameWidth = timesRomanBoldFont.widthOfTextAtSize(data.participantName, 28)
  page.drawText(data.participantName, {
    x: width / 2 - nameWidth / 2,
    y: height - 230,
    size: 28,
    font: timesRomanBoldFont,
    color: darkGray,
  })
  
  // Underline for name
  page.drawLine({
    start: { x: width / 2 - 200, y: height - 240 },
    end: { x: width / 2 + 200, y: height - 240 },
    thickness: 1,
    color: rgb(0.82, 0.84, 0.86),
  })
  
  // Recognition text
  page.drawText('for successfully attending', {
    x: width / 2 - 100,
    y: height - 280,
    size: 14,
    font: helveticaFont,
    color: gray,
  })
  
  // Event title
  const eventTitleWidth = timesRomanBoldFont.widthOfTextAtSize(data.eventTitle, 22)
  page.drawText(data.eventTitle, {
    x: width / 2 - eventTitleWidth / 2,
    y: height - 320,
    size: 22,
    font: timesRomanBoldFont,
    color: blue,
  })
  
  // Event details
  const eventDetails = data.eventLocation 
    ? `Held on ${data.eventDate} at ${data.eventLocation}`
    : `Held on ${data.eventDate}`
  const detailsWidth = helveticaFont.widthOfTextAtSize(eventDetails, 12)
  page.drawText(eventDetails, {
    x: width / 2 - detailsWidth / 2,
    y: height - 360,
    size: 12,
    font: helveticaFont,
    color: gray,
  })
  
  // Certificate ID
  if (data.certificateId) {
    const certIdText = `Certificate ID: ${data.certificateId}`
    const certIdWidth = helveticaFont.widthOfTextAtSize(certIdText, 8)
    page.drawText(certIdText, {
      x: width / 2 - certIdWidth / 2,
      y: height - 400,
      size: 8,
      font: helveticaFont,
      color: rgb(0.61, 0.64, 0.69),
    })
  }
  
  // Signature line (left)
  page.drawLine({
    start: { x: 120, y: 120 },
    end: { x: 280, y: 120 },
    thickness: 1,
    color: rgb(0.82, 0.84, 0.86),
  })
  page.drawText('Authorized Signature', {
    x: 150,
    y: 100,
    size: 10,
    font: helveticaFont,
    color: gray,
  })
  
  // Date line (right)
  page.drawLine({
    start: { x: width - 280, y: 120 },
    end: { x: width - 120, y: 120 },
    thickness: 1,
    color: rgb(0.82, 0.84, 0.86),
  })
  page.drawText('Date of Issue', {
    x: width - 250,
    y: 100,
    size: 10,
    font: helveticaFont,
    color: gray,
  })
  
  const issueDate = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })
  page.drawText(issueDate, {
    x: width - 260,
    y: 85,
    size: 9,
    font: helveticaFont,
    color: gray,
  })
  
  // Organization name at bottom
  page.drawText('EVENTICS', {
    x: width / 2 - 40,
    y: 50,
    size: 14,
    font: timesRomanBoldFont,
    color: blue,
  })
  
  page.drawText('College Event Management System', {
    x: width / 2 - 100,
    y: 35,
    size: 9,
    font: helveticaFont,
    color: rgb(0.61, 0.64, 0.69),
  })
  
  // Serialize the PDF to bytes
  const pdfBytes = await pdfDoc.save()
  return Buffer.from(pdfBytes)
}