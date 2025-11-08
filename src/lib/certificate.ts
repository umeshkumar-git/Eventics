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
  const timesRomanBoldFont = await pdfDoc.embedFont(StandardFonts.TimesRomanBold)
  const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica)
  
  const { width, height } = page.getSize()
  
  // Colors - Professional navy and gold scheme
  const navy = rgb(0.09, 0.20, 0.38) // Dark navy blue
  const gold = rgb(0.72, 0.53, 0.04) // Gold
  const darkText = rgb(0.13, 0.13, 0.13) // Almost black
  const mediumGray = rgb(0.40, 0.40, 0.40) // Medium gray
  const lightGray = rgb(0.70, 0.70, 0.70) // Light gray

  // Draw outer border
  page.drawRectangle({
    x: 40,
    y: 40,
    width: width - 80,
    height: height - 80,
    borderColor: navy,
    borderWidth: 4,
  })
  
  // Draw inner border
  page.drawRectangle({
    x: 50,
    y: 50,
    width: width - 100,
    height: height - 100,
    borderColor: gold,
    borderWidth: 2,
  })
  
  // Title
  const titleText = 'CERTIFICATE OF ATTENDANCE'
  const titleWidth = timesRomanBoldFont.widthOfTextAtSize(titleText, 38)
  page.drawText(titleText, {
    x: width / 2 - titleWidth / 2,
    y: height - 110,
    size: 38,
    font: timesRomanBoldFont,
    color: navy,
  })
  
  // Decorative line under title
  page.drawLine({
    start: { x: width / 2 - 150, y: height - 125 },
    end: { x: width / 2 + 150, y: height - 125 },
    thickness: 2,
    color: gold,
  })
  
  // Subtitle
  const subtitleText = 'This is proudly presented to'
  const subtitleWidth = helveticaFont.widthOfTextAtSize(subtitleText, 14)
  page.drawText(subtitleText, {
    x: width / 2 - subtitleWidth / 2,
    y: height - 175,
    size: 14,
    font: helveticaFont,
    color: mediumGray,
  })
  
  // Participant name
  const nameWidth = timesRomanBoldFont.widthOfTextAtSize(data.participantName, 32)
  page.drawText(data.participantName, {
    x: width / 2 - nameWidth / 2,
    y: height - 225,
    size: 32,
    font: timesRomanBoldFont,
    color: darkText,
  })
  
  // Underline for name
  page.drawLine({
    start: { x: width / 2 - 220, y: height - 235 },
    end: { x: width / 2 + 220, y: height - 235 },
    thickness: 1,
    color: lightGray,
  })
  
  // Recognition text
  const recognitionText = 'for successfully attending'
  const recognitionWidth = helveticaFont.widthOfTextAtSize(recognitionText, 14)
  page.drawText(recognitionText, {
    x: width / 2 - recognitionWidth / 2,
    y: height - 275,
    size: 14,
    font: helveticaFont,
    color: mediumGray,
  })
  
  // Event title
  const eventTitleWidth = timesRomanBoldFont.widthOfTextAtSize(data.eventTitle, 24)
  page.drawText(data.eventTitle, {
    x: width / 2 - eventTitleWidth / 2,
    y: height - 315,
    size: 24,
    font: timesRomanBoldFont,
    color: navy,
  })
  
  // Event details
  const eventDetails = data.eventLocation 
    ? `Held on ${data.eventDate} at ${data.eventLocation}`
    : `Held on ${data.eventDate}`
  const detailsWidth = helveticaFont.widthOfTextAtSize(eventDetails, 12)
  page.drawText(eventDetails, {
    x: width / 2 - detailsWidth / 2,
    y: height - 355,
    size: 12,
    font: helveticaFont,
    color: mediumGray,
  })
  
  // Signature section (left)
  const sigLineY = 130
  
  // Signature text above the line
  const sigNameText = 'EVENTICS'
  const sigNameWidth = timesRomanBoldFont.widthOfTextAtSize(sigNameText, 12)
  page.drawText(sigNameText, {
    x: 230 - sigNameWidth / 2,
    y: sigLineY + 5,
    size: 12,
    font: timesRomanBoldFont,
    color: navy,
  })
  
  // Signature line
  page.drawLine({
    start: { x: 150, y: sigLineY },
    end: { x: 310, y: sigLineY },
    thickness: 1,
    color: lightGray,
  })
  
  // Label below the line
  const sigText = 'Authorized Signature'
  const sigTextWidth = helveticaFont.widthOfTextAtSize(sigText, 10)
  page.drawText(sigText, {
    x: 230 - sigTextWidth / 2,
    y: sigLineY - 20,
    size: 10,
    font: helveticaFont,
    color: mediumGray,
  })
  
  // Date section (right)
  const issueDate = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })
  const issueDateWidth = helveticaFont.widthOfTextAtSize(issueDate, 11)
  page.drawText(issueDate, {
    x: width - 230 - issueDateWidth / 2,
    y: sigLineY + 5,
    size: 11,
    font: helveticaFont,
    color: darkText,
  })
  
  // Date line
  page.drawLine({
    start: { x: width - 310, y: sigLineY },
    end: { x: width - 150, y: sigLineY },
    thickness: 1,
    color: lightGray,
  })
  
  // Label below the line
  const dateText = 'Date of Issue'
  const dateTextWidth = helveticaFont.widthOfTextAtSize(dateText, 10)
  page.drawText(dateText, {
    x: width - 230 - dateTextWidth / 2,
    y: sigLineY - 20,
    size: 10,
    font: helveticaFont,
    color: mediumGray,
  })
  
  // Organization name at bottom
  const orgText = 'EVENTICS'
  const orgWidth = timesRomanBoldFont.widthOfTextAtSize(orgText, 16)
  page.drawText(orgText, {
    x: width / 2 - orgWidth / 2,
    y: 70,
    size: 16,
    font: timesRomanBoldFont,
    color: navy,
  })
  
  // Serialize the PDF to bytes
  const pdfBytes = await pdfDoc.save()
  return Buffer.from(pdfBytes)
}
