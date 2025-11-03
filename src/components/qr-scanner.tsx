'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Camera, CameraOff, RotateCcw } from 'lucide-react'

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
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const scannerRef = useRef<any>(null)

  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [])

  const startCamera = async () => {
    try {
      setCameraError(null)
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      })
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        streamRef.current = stream
        setCameraActive(true)
        
        // Initialize ZXing scanner
        const { BrowserMultiFormatReader } = await import('@zxing/browser')
        scannerRef.current = new BrowserMultiFormatReader()
        
        // Start continuous scanning
        scannerRef.current.decodeFromVideoDevice(
          undefined,
          videoRef.current,
          (result: any, error: any) => {
            if (result) {
              const qrText = result.getText()
              setQrData(qrText)
              handleScan(qrText)
              stopCamera()
            }
          }
        )
      }
    } catch (error) {
      console.error('Camera error:', error)
      setCameraError('Failed to access camera. Please check permissions.')
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    if (scannerRef.current) {
      scannerRef.current.reset()
      scannerRef.current = null
    }
    setCameraActive(false)
  }

  const handleScan = async (data?: string) => {
    const scanData = data || qrData
    if (!scanData.trim()) return

    setLoading(true)
    setScanResult(null)

    try {
      const response = await fetch('/api/scan-qr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ qr_data: scanData }),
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
    stopCamera()
    setCameraError(null)
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>QR Code Scanner</CardTitle>
        <CardDescription>
          Scan participant QR codes to mark attendance
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Camera Section */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Label>Camera Scanner</Label>
            <div className="flex space-x-2">
              {!cameraActive ? (
                <Button onClick={startCamera} variant="outline" size="sm">
                  <Camera className="w-4 h-4 mr-2" />
                  Start Camera
                </Button>
              ) : (
                <Button onClick={stopCamera} variant="outline" size="sm">
                  <CameraOff className="w-4 h-4 mr-2" />
                  Stop Camera
                </Button>
              )}
            </div>
          </div>

          {cameraActive && (
            <div className="relative">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-64 bg-black rounded-lg"
              />
              <div className="absolute inset-0 border-2 border-blue-500 rounded-lg pointer-events-none">
                <div className="absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-blue-500"></div>
                <div className="absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-blue-500"></div>
                <div className="absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-blue-500"></div>
                <div className="absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-blue-500"></div>
              </div>
            </div>
          )}

          {cameraError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{cameraError}</p>
            </div>
          )}
        </div>

        {/* Manual Input Section */}
        <div className="space-y-2">
          <Label htmlFor="qr-data">Manual QR Code Input</Label>
          <Input
            id="qr-data"
            placeholder="Paste QR code data here"
            value={qrData}
            onChange={(e) => setQrData(e.target.value)}
          />
        </div>

        <div className="flex space-x-2">
          <Button onClick={() => handleScan()} disabled={loading || !qrData.trim()} className="flex-1">
            {loading ? 'Scanning...' : 'Process QR Code'}
          </Button>
          <Button variant="outline" onClick={resetScanner}>
            <RotateCcw className="w-4 h-4 mr-2" />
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
          <p>Point the camera at a QR code to automatically scan, or paste QR data manually above.</p>
        </div>
      </CardContent>
    </Card>
  )
}