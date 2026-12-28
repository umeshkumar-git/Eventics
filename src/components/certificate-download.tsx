'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'
import { getAuthHeaders } from '@/lib/auth'

interface CertificateDownloadProps {
  eventId: string
  eventTitle: string
  attended: boolean
  userId?: string
}

export function CertificateDownload({
  eventId,
  eventTitle,
  attended,
  userId
}: CertificateDownloadProps) {
  const [loading, setLoading] = useState(false)

  const handleDownload = async () => {
    if (!attended) {
      alert('Certificate is only available for attended events')
      return
    }

    if (!userId) {
      alert('User information not available')
      return
    }

    setLoading(true)

    try {
      const authHeaders = await getAuthHeaders()
      const response = await fetch('/api/certificates/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({ eventId, userId }),
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `certificate-${eventTitle.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.pdf`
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
      <div className="flex justify-center">
        <Button disabled variant="outline" size="sm" className="text-xs sm:text-sm">
          Certificate Available After Attendance
        </Button>
      </div>
    )
  }

  return (
    <div className="flex justify-center">
      <Button onClick={handleDownload} disabled={loading} size="sm" className="text-xs sm:text-sm">
        <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
        {loading ? 'Generating...' : 'Download Certificate'}
      </Button>
    </div>
  )
}