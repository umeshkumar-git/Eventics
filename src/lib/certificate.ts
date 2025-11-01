export async function generateCertificate(
  participantName: string,
  eventTitle: string,
  eventDate: string
): Promise<Buffer> {
  // Dynamic import to avoid build issues
  const PDFDocument = (await import('pdfkit')).default

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', layout: 'landscape' })
      const chunks: Buffer[] = []

      doc.on('data', (chunk) => chunks.push(chunk))
      doc.on('end', () => resolve(Buffer.concat(chunks)))

      // Certificate design
      const pageWidth = doc.page.width
      const pageHeight = doc.page.height

      // Background
      doc.rect(0, 0, pageWidth, pageHeight).fill('#f8f9fa')

      // Border
      doc.rect(50, 50, pageWidth - 100, pageHeight - 100)
         .stroke('#2563eb')

      // Title
      doc.fontSize(36)
         .fillColor('#1e40af')
         .text('CERTIFICATE OF COMPLETION', 0, 150, { align: 'center' })

      // Subtitle
      doc.fontSize(18)
         .fillColor('#374151')
         .text('This is to certify that', 0, 220, { align: 'center' })

      // Participant name
      doc.fontSize(32)
         .fillColor('#1f2937')
         .text(participantName, 0, 270, { align: 'center' })

      // Event details
      doc.fontSize(18)
         .fillColor('#374151')
         .text('has successfully completed', 0, 330, { align: 'center' })

      doc.fontSize(24)
         .fillColor('#1e40af')
         .text(eventTitle, 0, 370, { align: 'center' })

      doc.fontSize(16)
         .fillColor('#6b7280')
         .text(`Event Date: ${eventDate}`, 0, 420, { align: 'center' })

      // Footer
      doc.fontSize(14)
         .fillColor('#9ca3af')
         .text('Eventics - College Event Management System', 0, 500, { align: 'center' })

      // Date of issue
      doc.fontSize(12)
         .fillColor('#9ca3af')
         .text(`Issued on: ${new Date().toLocaleDateString()}`, 0, 520, { align: 'center' })

      doc.end()
    } catch (error) {
      reject(error)
    }
  })
}