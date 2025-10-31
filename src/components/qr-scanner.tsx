'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'

interface ScanResult {
  success: boolean
  participant?: string
  event?: string
  already_attended?: boolean
  error?: string
}

export function QRScanner() {
  const [qrData, setQrData] = useState('')
  const [scanResult, setScanResult] = useState<ScanResult | null>(null)
  const [loading, setLoading] = useState(false)

  const handleScan = async () => {
    if (!qrData.trim()) return

    setLoading(true)
    setScanResult(null)

    try {
      const response = await fetch('/api/scan-qr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ qr_data: qrData }),
      })

      const result = await response.json()

      if (response.ok) {
        setScanResult(result)
      } else {
        setScanResult({ success: false, error: result.error })
      }
    } catch (error) {
      setScanResult({ success: false, error: 'Failed to scan QR code' })
    } finally {
      setLoading(false)
    }
  }

  const resetScanner = () => {
    setQrData('')
    setScanResult(null)
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>QR Code Scanner</CardTitle>
        <CardDescription>
          Scan participant QR codes to mark attendance
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="qr-data">QR Code Data</Label>
          <Input
            id="qr-data"
            placeholder="Paste QR code data here or scan with camera"
            value={qrData}
            onChange={(e) => setQrData(e.target.value)}
          />
        </div>

        <div className="flex space-x-2">
          <Button onClick={handleScan} disabled={loading || !qrData.trim()} className="flex-1">
            {loading ? 'Scanning...' : 'Scan QR Code'}
          </Button>
          <Button variant="outline" onClick={resetScanner}>
            Reset
          </Button>
        </div>

        {scanResult && (
          <div className="mt-4 p-4 rounded-lg border">
            {scanResult.success ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Badge variant="default">Success</Badge>
                  {scanResult.already_attended && (
                    <Badge variant="secondary">Already Attended</Badge>
                  )}
                </div>
                <div>
                  <p className="font-medium">{scanResult.participant}</p>
                  <p className="text-sm text-gray-600">{scanResult.event}</p>
                </div>
                {scanResult.already_attended ? (
                  <p className="text-sm text-yellow-600">
                    This participant was already marked as attended.
                  </p>
                ) : (
                  <p className="text-sm text-green-600">
                    Attendance marked successfully!
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <Badge variant="destructive">Error</Badge>
                <p className="text-sm text-red-600">{scanResult.error}</p>
              </div>
            )}
          </div>
        )}

        <div className="text-xs text-gray-500 mt-4">
          <p>Note: In a real implementation, you would integrate with a camera-based QR scanner library like react-qr-scanner or zxing-js.</p>
        </div>
      </CardContent>
    </Card>
  )
}