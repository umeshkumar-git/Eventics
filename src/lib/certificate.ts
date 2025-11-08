interface CertificateData {
  participantName: string
  eventTitle: string
  eventDate: string
  eventLocation?: string
  certificateId?: string
}

export async function generateCertificate(data: CertificateData): Promise<Buffer> {
  const PDFDocument = (await import('pdfkit')).default

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ 
        size: 'A4', 
        layout: 'landscape',
        margins: { top: 50, bottom: 50, left: 50, right: 50 }
      })
      const chunks: Uint8Array[] = []

      doc.on('data', (chunk: Uint8Array) => chunks.push(chunk))
      doc.on('end', () => resolve(Buffer.concat(chunks)))
      doc.on('error', (err: Error) => reject(err))

      const pageWidth = doc.page.width
      const pageHeight = doc.page.height

      // Background gradient effect with rectangles
      doc.rect(0, 0, pageWidth, pageHeight).fill('#ffffff')
      
      // Decorative corner elements
      doc.save()
      doc.fillColor('#2563eb').opacity(0.1)
      doc.polygon([0, 0], [150, 0], [0, 150]).fill()
      doc.polygon([pageWidth, 0], [pageWidth - 150, 0], [pageWidth, 150]).fill()
      doc.polygon([0, pageHeight], [150, pageHeight], [0, pageHeight - 150]).fill()
      doc.polygon([pageWidth, pageHeight], [pageWidth - 150, pageHeight], [pageWidth, pageHeight - 150]).fill()
      doc.restore()

      // Outer border
      doc.lineWidth(3)
      doc.rect(40, 40, pageWidth - 80, pageHeight - 80)
         .stroke('#2563eb')

      // Inner border
      doc.lineWidth(1)
      doc.rect(50, 50, pageWidth - 100, pageHeight - 100)
         .stroke('#60a5fa')

      // Decorative line at top
      doc.lineWidth(2)
      doc.moveTo(pageWidth / 2 - 100, 100)
         .lineTo(pageWidth / 2 + 100, 100)
         .stroke('#2563eb')

      // Title
      doc.fontSize(42)
         .font('Helvetica-Bold')
         .fillColor('#1e40af')
         .text('CERTIFICATE OF ATTENDANCE', 0, 120, { 
           align: 'center',
           width: pageWidth
         })

      // Decorative line under title
      doc.lineWidth(1)
      doc.moveTo(pageWidth / 2 - 150, 175)
         .lineTo(pageWidth / 2 + 150, 175)
         .stroke('#93c5fd')

      // Subtitle
      doc.fontSize(16)
         .font('Helvetica')
         .fillColor('#6b7280')
         .text('This is proudly presented to', 0, 200, { 
           align: 'center',
           width: pageWidth
         })

      // Participant name with underline
      const nameY = 240
      doc.fontSize(36)
         .font('Helvetica-Bold')
         .fillColor('#1f2937')
         .text(data.participantName, 0, nameY, { 
           align: 'center',
           width: pageWidth
         })

      // Underline for name
      doc.lineWidth(1)
      doc.moveTo(pageWidth / 2 - 200, nameY + 45)
         .lineTo(pageWidth / 2 + 200, nameY + 45)
         .stroke('#d1d5db')

      // Recognition text
      doc.fontSize(16)
         .font('Helvetica')
         .fillColor('#6b7280')
         .text('for successfully attending', 0, 310, { 
           align: 'center',
           width: pageWidth
         })

      // Event title
      doc.fontSize(28)
         .font('Helvetica-Bold')
         .fillColor('#2563eb')
         .text(data.eventTitle, 0, 345, { 
           align: 'center',
           width: pageWidth
         })

      // Event details
      const detailsY = 395
      doc.fontSize(14)
         .font('Helvetica')
         .fillColor('#4b5563')
      
      if (data.eventLocation) {
        doc.text(`Held on ${data.eventDate} at ${data.eventLocation}`, 0, detailsY, { 
          align: 'center',
          width: pageWidth
        })
      } else {
        doc.text(`Held on ${data.eventDate}`, 0, detailsY, { 
          align: 'center',
          width: pageWidth
        })
      }

      // Certificate ID
      if (data.certificateId) {
        doc.fontSize(10)
           .font('Helvetica')
           .fillColor('#9ca3af')
           .text(`Certificate ID: ${data.certificateId}`, 0, 450, { 
             align: 'center',
             width: pageWidth
           })
      }

      // Footer section
      const footerY = pageHeight - 120
      
      // Signature line (left)
      doc.lineWidth(1)
      doc.moveTo(120, footerY)
         .lineTo(280, footerY)
         .stroke('#d1d5db')
      
      doc.fontSize(11)
         .font('Helvetica')
         .fillColor('#6b7280')
         .text('Authorized Signature', 120, footerY + 10, { 
           width: 160,
           align: 'center'
         })

      // Date line (right)
      doc.lineWidth(1)
      doc.moveTo(pageWidth - 280, footerY)
         .lineTo(pageWidth - 120, footerY)
         .stroke('#d1d5db')
      
      doc.fontSize(11)
         .font('Helvetica')
         .fillColor('#6b7280')
         .text('Date of Issue', pageWidth - 280, footerY + 10, { 
           width: 160,
           align: 'center'
         })
      
      doc.fontSize(10)
         .fillColor('#4b5563')
         .text(new Date().toLocaleDateString('en-US', { 
           year: 'numeric', 
           month: 'long', 
           day: 'numeric' 
         }), pageWidth - 280, footerY + 25, { 
           width: 160,
           align: 'center'
         })

      // Organization name at bottom
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .fillColor('#2563eb')
         .text('EVENTICS', 0, pageHeight - 60, { 
           align: 'center',
           width: pageWidth
         })
      
      doc.fontSize(10)
         .font('Helvetica')
         .fillColor('#9ca3af')
         .text('College Event Management System', 0, pageHeight - 45, { 
           align: 'center',
           width: pageWidth
         })

      doc.end()
    } catch (error) {
      reject(error)
    }
  })
}