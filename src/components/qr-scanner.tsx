'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Camera, CameraOff, RotateCcw, CheckCircle, XCircle, Scan } from 'lucide-react'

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
  const [scanning, setScanning] = useState(false)
  const [scanAnimation, setScanAnimation] = useState(false)
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null)
  const [cameraLoading, setCameraLoading] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const scannerRef = useRef<any>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    // Create audio for scan feedback (only in browser)
    if (typeof window !== 'undefined') {
      audioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT')
    }
    
    return () => {
      stopCamera()
      if (audioRef.current) {
        audioRef.current = null
      }
    }
  }, [])

  // Auto-hide notifications after 3 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null)
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [notification])

  const playSuccessSound = () => {
    try {
      if (audioRef.current) {
        audioRef.current.currentTime = 0
        audioRef.current.play().catch(e => console.log('Audio play failed:', e))
      }
    } catch (error) {
      console.log('Audio not supported')
    }
  }

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
    if (type === 'success') {
      playSuccessSound()
    }
  }

  const startCamera = async () => {
    try {
      setCameraError(null)
      setNotification(null)
      setCameraLoading(true)
      console.log('Starting camera...')
      
      // Request camera access with optimized settings for QR scanning
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280, min: 640 },
          height: { ideal: 720, min: 480 }
        } 
      })
      
      console.log('Camera stream obtained:', stream)
      
      if (videoRef.current) {
        // Set the video source
        videoRef.current.srcObject = stream
        streamRef.current = stream
        
        // Set camera active immediately to show preview
        setCameraActive(true)
        setScanning(true)
        
        console.log('Video element configured')
        
        // Force video to play
        try {
          await videoRef.current.play()
          console.log('Video playing')
        } catch (playError) {
          console.log('Video play error (might be normal):', playError)
        }
        
        setCameraLoading(false)
        showNotification('success', 'Camera ready! Point at QR code to scan')
        
        // Wait a bit for video to start, then initialize scanner
        setTimeout(async () => {
          try {
            console.log('Initializing QR scanner...')
            const { BrowserMultiFormatReader } = await import('@zxing/browser')
            scannerRef.current = new BrowserMultiFormatReader()
            
            console.log('Starting continuous QR scanning...')
            
            // Start continuous scanning with better error handling
            try {
              await scannerRef.current.decodeFromVideoDevice(
                undefined,
                videoRef.current,
                (result: any, err: any) => {
                  if (result) {
                    console.log('QR Code detected:', result.getText())
                    const qrText = result.getText()
                    setQrData(qrText)
                    setScanAnimation(true)
                    
                    // Reset animation after 500ms
                    setTimeout(() => setScanAnimation(false), 500)
                    
                    showNotification('success', 'QR Code detected! Processing...')
                    handleScan(qrText)
                    stopCamera()
                  }
                  // Note: err parameter contains scanning errors which are normal during continuous scanning
                  // We only log them for debugging, not as actual errors
                  if (err && err.name !== 'NotFoundException') {
                    console.log('Scanner info:', err.name, err.message)
                  }
                }
              )
              console.log('QR scanner initialized and running')
            } catch (decodeError) {
              console.error('Decode error:', decodeError)
              setCameraError('Failed to start QR scanning: ' + (decodeError instanceof Error ? decodeError.message : 'Unknown error'))
            }
          } catch (scannerError) {
            console.error('Scanner initialization error:', scannerError)
            setCameraError('Failed to initialize QR scanner: ' + (scannerError instanceof Error ? scannerError.message : 'Unknown error'))
          }
        }, 2000)
      }
    } catch (error) {
      console.error('Camera error:', error)
      setCameraLoading(false)
      setCameraError(`Failed to access camera: ${error instanceof Error ? error.message : 'Unknown error'}. Please check permissions and ensure you're using HTTPS.`)
      showNotification('error', 'Camera access failed. Check permissions.')
    }
  }

  const stopCamera = () => {
    console.log('Stopping camera and scanner...')
    
    // Stop video stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop()
        console.log('Stopped video track:', track.kind)
      })
      streamRef.current = null
    }
    
    // Stop QR scanner
    if (scannerRef.current) {
      try {
        scannerRef.current.reset()
        console.log('QR scanner reset')
      } catch (resetError) {
        console.log('Scanner reset error (might be normal):', resetError)
      }
      scannerRef.current = null
    }
    
    // Clear video source
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    
    setCameraActive(false)
    setScanning(false)
    setScanAnimation(false)
    setCameraLoading(false)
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
        if (result.success) {
          if (result.already_attended) {
            showNotification('error', `${result.participant} was already marked as attended`)
          } else {
            showNotification('success', `✅ ${result.participant} attendance marked successfully!`)
          }
        } else {
          showNotification('error', result.error || 'Scan failed')
        }
      } else {
        setScanResult({ success: false, error: result.error })
        showNotification('error', result.error || 'Failed to process QR code')
      }
    } catch (error) {
      const errorMsg = 'Failed to scan QR code'
      setScanResult({ success: false, error: errorMsg })
      showNotification('error', errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const resetScanner = () => {
    setQrData('')
    setScanResult(null)
    stopCamera()
    setCameraError(null)
    setNotification(null)
    setScanAnimation(false)
    setCameraLoading(false)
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
        {/* Notification Toast */}
        {notification && (
          <div className={`p-4 rounded-lg border-l-4 ${
            notification.type === 'success' 
              ? 'bg-green-50 border-green-400 text-green-700' 
              : 'bg-red-50 border-red-400 text-red-700'
          } animate-in slide-in-from-top-2 duration-300`}>
            <div className="flex items-center">
              {notification.type === 'success' ? (
                <CheckCircle className="w-5 h-5 mr-2" />
              ) : (
                <XCircle className="w-5 h-5 mr-2" />
              )}
              <p className="font-medium">{notification.message}</p>
            </div>
          </div>
        )}

        {/* Camera Section */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <Label className="flex items-center">
              <Scan className="w-4 h-4 mr-2" />
              Camera Scanner
              {scanning && (
                <Badge variant="secondary" className="ml-2 animate-pulse">
                  Scanning...
                </Badge>
              )}
            </Label>
            <div className="flex space-x-2">
              {!cameraActive && !cameraLoading ? (
                <Button onClick={startCamera} variant="outline" size="sm">
                  <Camera className="w-4 h-4 mr-2" />
                  Start Camera
                </Button>
              ) : cameraLoading ? (
                <Button disabled variant="outline" size="sm">
                  <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600"></div>
                  Starting...
                </Button>
              ) : (
                <Button onClick={stopCamera} variant="outline" size="sm">
                  <CameraOff className="w-4 h-4 mr-2" />
                  Stop Camera
                </Button>
              )}
            </div>
          </div>

          {(cameraActive || cameraLoading) && (
            <div className="relative bg-black rounded-lg overflow-hidden">
              {cameraLoading && (
                <div className="absolute inset-0 bg-gray-900 flex items-center justify-center z-10">
                  <div className="text-center text-white">
                    <div className="w-8 h-8 mx-auto mb-2 animate-spin rounded-full border-2 border-gray-300 border-t-white"></div>
                    <p>Starting camera...</p>
                  </div>
                </div>
              )}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-80 bg-gray-900 rounded-lg object-cover"
                style={{ minHeight: '320px' }}
                onLoadedMetadata={() => console.log('Video metadata loaded')}
                onCanPlay={() => console.log('Video can play')}
                onError={(e) => console.error('Video error:', e)}
              />
              
              {/* Enhanced Scanning Overlay */}
              <div className="absolute inset-0 rounded-lg pointer-events-none">
                {/* Scanning Frame */}
                <div className={`absolute inset-4 border-2 rounded-lg transition-all duration-300 ${
                  scanAnimation ? 'border-green-400 shadow-lg shadow-green-400/50' : 'border-blue-500'
                }`}>
                  {/* Corner Indicators */}
                  <div className={`absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 rounded-tl-lg transition-colors duration-300 ${
                    scanAnimation ? 'border-green-400' : 'border-blue-500'
                  }`}></div>
                  <div className={`absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 rounded-tr-lg transition-colors duration-300 ${
                    scanAnimation ? 'border-green-400' : 'border-blue-500'
                  }`}></div>
                  <div className={`absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 rounded-bl-lg transition-colors duration-300 ${
                    scanAnimation ? 'border-green-400' : 'border-blue-500'
                  }`}></div>
                  <div className={`absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 rounded-br-lg transition-colors duration-300 ${
                    scanAnimation ? 'border-green-400' : 'border-blue-500'
                  }`}></div>
                  
                  {/* Scanning Line Animation */}
                  {scanning && !scanAnimation && (
                    <div className="absolute inset-0 overflow-hidden rounded-lg">
                      <div className="absolute w-full h-0.5 bg-blue-500 animate-pulse" 
                           style={{
                             top: '50%',
                             animation: 'scan-line 2s linear infinite'
                           }}>
                      </div>
                    </div>
                  )}
                  
                  {/* Success Animation */}
                  {scanAnimation && (
                    <div className="absolute inset-0 bg-green-400/20 rounded-lg animate-pulse">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <CheckCircle className="w-16 h-16 text-green-400 animate-bounce" />
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Instructions */}
                <div className="absolute bottom-2 left-2 right-2">
                  <div className="bg-black/70 text-white text-sm px-3 py-2 rounded-lg text-center">
                    {scanning ? 'Point camera at QR code' : 'Camera initializing...'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {cameraError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center">
                <XCircle className="w-5 h-5 text-red-500 mr-2" />
                <p className="text-sm text-red-600">{cameraError}</p>
              </div>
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
          {cameraActive && (
            <Button 
              variant="outline" 
              onClick={async () => {
                if (scannerRef.current && videoRef.current) {
                  try {
                    console.log('Manual scan attempt...')
                    const result = await scannerRef.current.decodeOnceFromVideoDevice(undefined, videoRef.current)
                    if (result) {
                      const qrText = result.getText()
                      console.log('Manual scan result:', qrText)
                      setQrData(qrText)
                      showNotification('success', 'Manual scan successful!')
                      handleScan(qrText)
                    }
                  } catch (manualError) {
                    console.log('Manual scan failed:', manualError)
                    showNotification('error', 'No QR code detected in current frame')
                  }
                }
              }}
            >
              <Scan className="w-4 h-4 mr-2" />
              Manual Scan
            </Button>
          )}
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

        {/* Debug Section */}
        <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
          <Label className="text-xs font-medium">Debug & Testing</Label>
          <div className="flex space-x-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                const testData = JSON.stringify({
                  eventId: 'test-event-123',
                  userId: 'test-user-456', 
                  registrationId: 'test-reg-789',
                  timestamp: new Date().toISOString()
                })
                setQrData(testData)
                showNotification('success', 'Test QR data loaded')
              }}
            >
              Load Test QR
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                console.log('Current states:', {
                  cameraActive,
                  scanning,
                  cameraLoading,
                  hasStream: !!streamRef.current,
                  hasScanner: !!scannerRef.current,
                  videoElement: !!videoRef.current
                })
                showNotification('success', 'Debug info logged to console')
              }}
            >
              Debug Info
            </Button>
          </div>
        </div>

        <div className="text-xs text-gray-500 mt-4">
          <p>Point the camera at a QR code to automatically scan, or paste QR data manually above.</p>
          <p className="mt-1">Use &quot;Load Test QR&quot; to test with sample data, or &quot;Debug Info&quot; to check scanner status.</p>
        </div>
      </CardContent>
      
      {/* CSS for scanning animation */}
      <style jsx>{`
        @keyframes scan-line {
          0% { top: 10%; opacity: 1; }
          50% { opacity: 0.5; }
          100% { top: 90%; opacity: 1; }
        }
      `}</style>
    </Card>
  )
}