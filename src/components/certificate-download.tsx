'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'

interface CertificateDownloadProps {
  registrationId: string
  participantName: string
  participantEmail: string
  eventTitle: string
  eventDate: string
  attended: boolean
}

export function CertificateDownload({
  registrationId,
  participantName,
  participantEmail,
  eventTitle,
  eventDate,
  attended
}: CertificateDownloadProps) {
  const [loading, setLoading] = useState(false)

  const handleDownload = async () => {
    if (!attended) {
      alert('Certificate is only available for attended events')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/certificate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          registration_id: registrationId,
          participant_name: participantName,
          participant_email: participantEmail,
          event_title: eventTitle,
          event_date: eventDate,
        }),
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${eventTitle}-certificate.pdf`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to download certificate')
      }
    } catch (error) {
      console.error('Error downloading certificate:', error)
      alert('Failed to download certificate')
    } finally {
      setLoading(false)
    }
  }

  if (!attended) {
    return (
      <Button disabled variant="outline" size="sm">
        Certificate Available After Attendance
      </Button>
    )
  }

  return (
    <Button onClick={handleDownload} disabled={loading} size="sm">
      <Download className="w-4 h-4 mr-2" />
      {loading ? 'Generating...' : 'Download Certificate'}
    </Button>
  )
}