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
  const [isProcessing, setIsProcessing] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const scannerRef = useRef<any>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const lastScannedRef = useRef<string | null>(null)
  const scanTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    // Create a simple beep sound for scan feedback (only in browser)
    if (typeof window !== 'undefined') {
      // Create a simple audio context for beep sound
      try {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
        audioRef.current = {
          play: () => {
            try {
              const oscillator = audioContext.createOscillator()
              const gainNode = audioContext.createGain()
              oscillator.connect(gainNode)
              gainNode.connect(audioContext.destination)
              oscillator.frequency.setValueAtTime(800, audioContext.currentTime)
              gainNode.gain.setValueAtTime(0.1, audioContext.currentTime)
              gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1)
              oscillator.start(audioContext.currentTime)
              oscillator.stop(audioContext.currentTime + 0.1)
            } catch (e) {
              console.log('Audio beep failed:', e)
            }
          }
        } as any
      } catch (e) {
        console.log('Audio context not supported')
        audioRef.current = { play: () => {} } as any
      }
    }
    
    return () => {
      stopCamera()
      if (audioRef.current) {
        audioRef.current = null
      }
      if (scanTimeoutRef.current) {
        clearTimeout(scanTimeoutRef.current)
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
        
        // Wait for video to be ready, then initialize scanner
        const initializeScanner = async () => {
          try {
            console.log('Initializing QR scanner...')
            const { BrowserMultiFormatReader } = await import('@zxing/browser')
            const reader = new BrowserMultiFormatReader()
            scannerRef.current = reader
            
            // Configure scanner with better settings
            reader.timeBetweenDecodingAttempts = 100 // Scan every 100ms for better responsiveness
            
            console.log('Starting continuous QR scanning...')
            
            // Start continuous scanning
            const controls = await reader.decodeFromVideoDevice(
              undefined, // Use default camera
              videoRef.current!,
              (result, err) => {
                // Only process if we have a result and we're not already processing
                if (result && !isProcessing && cameraActive && scannerRef.current) {
                  const qrText = result.getText()
                  console.log('QR Code detected automatically:', qrText)
                  
                  // Prevent duplicate scans
                  if (lastScannedRef.current === qrText) {
                    console.log('Duplicate QR code detected, ignoring...')
                    return
                  }
                  
                  // Process the QR code immediately
                  processDetectedQR(qrText)
                }
                
                // Log scanning errors for debugging (normal during continuous scanning)
                if (err && err.name !== 'NotFoundException' && err.name !== 'ChecksumException') {
                  console.log('Scanner debug:', err.name)
                }
              }
            )
            
            console.log('QR scanner initialized and running automatically')
            
          } catch (error) {
            console.error('Scanner initialization error:', error)
            setCameraError('Failed to initialize QR scanner: ' + (error instanceof Error ? error.message : 'Unknown error'))
          }
        }
        
        // Helper function to process detected QR codes
        const processDetectedQR = (qrText: string) => {
          console.log('Processing detected QR:', qrText)
          
          // Set processing state immediately
          setIsProcessing(true)
          
          // Clear any existing timeout
          if (scanTimeoutRef.current) {
            clearTimeout(scanTimeoutRef.current)
          }
          
          // Remember this QR code and set UI state
          lastScannedRef.current = qrText
          setQrData(qrText)
          setScanAnimation(true)
          
          // Reset animation after 500ms
          setTimeout(() => setScanAnimation(false), 500)
          
          showNotification('success', 'QR Code detected! Processing...')
          
          // Stop camera and process QR code
          setTimeout(() => {
            stopCamera()
            handleScan(qrText)
          }, 100)
          
          // Clear the last scanned QR after 3 seconds to allow rescanning
          scanTimeoutRef.current = setTimeout(() => {
            lastScannedRef.current = null
          }, 3000)
        }
        
        // Wait for video to be ready before initializing scanner
        if (videoRef.current) {
          const video = videoRef.current
          
          const onVideoReady = () => {
            console.log('Video ready, initializing scanner...')
            setTimeout(initializeScanner, 500) // Small delay to ensure video is fully ready
          }
          
          if (video.readyState >= 2) {
            // Video is already ready
            onVideoReady()
          } else {
            // Wait for video to be ready
            video.addEventListener('loadeddata', onVideoReady, { once: true })
            video.addEventListener('canplay', onVideoReady, { once: true })
          }
        }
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
    
    // Stop QR scanner first
    if (scannerRef.current) {
      try {
        // Try to stop the scanner if it has a stop method
        if (typeof scannerRef.current.reset === 'function') {
          scannerRef.current.reset()
        }
        console.log('QR scanner stopped')
      } catch (resetError) {
        console.log('Scanner stop error (might be normal):', resetError)
      }
      scannerRef.current = null
    }
    
    // Stop video stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        console.log('Stopping video track:', track.kind, track.readyState)
        track.stop()
      })
      streamRef.current = null
    }
    
    // Clear video source and pause
    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.srcObject = null
      videoRef.current.load() // Force reload to clear any cached stream
    }
    
    // Clear any pending timeouts
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current)
      scanTimeoutRef.current = null
    }
    
    // Reset all states
    setCameraActive(false)
    setScanning(false)
    setScanAnimation(false)
    setCameraLoading(false)
    setCameraError(null)
    setIsProcessing(false)
    lastScannedRef.current = null
    
    console.log('Camera and scanner stopped successfully')
  }

  const handleScan = async (data?: string) => {
    const scanData = data || qrData
    if (!scanData.trim()) return

    setLoading(true)
    setScanResult(null)

    try {
      console.log('Attempting to scan QR:', scanData)
      
      // First test if the API endpoint exists with a timeout
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout
        
        const testResponse = await fetch('/api/scan-qr', { 
          method: 'GET',
          signal: controller.signal
        })
        clearTimeout(timeoutId)
        
        console.log('API test response status:', testResponse.status)
        if (!testResponse.ok && testResponse.status === 404) {
          throw new Error('QR scanning API endpoint not found (404). This usually means:\n1. The API route is not deployed\n2. There\'s a deployment configuration issue\n3. The build process didn\'t include API routes\n\nPlease check your deployment logs.')
        }
      } catch (testError) {
        console.error('API test failed:', testError)
        if (testError instanceof Error) {
          if (testError.name === 'AbortError') {
            throw new Error('API endpoint timeout - the server may be slow or unavailable')
          }
          if (testError.message.includes('404')) {
            throw testError
          }
        }
        // If test fails for other reasons, continue with the actual request
        console.log('API test failed but continuing with scan attempt...')
      }

      const response = await fetch('/api/scan-qr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ qr_data: scanData }),
      })

      console.log('QR scan response status:', response.status)

      let result
      if (!response.ok) {
        // Try to parse the error response
        try {
          result = await response.json()
          console.log('QR scan result:', result)
          
          // If we get a JSON response with an error, it means the API is working
          // but the registration is invalid (which is expected for test data)
          if (result.error) {
            setScanResult({ success: false, error: result.error })
            showNotification('error', result.error)
            return
          }
        } catch (parseError) {
          // If we can't parse JSON, it's likely a real 404 (API not found)
          if (response.status === 404) {
            throw new Error('QR scanning service not available (404). The API endpoint may not be deployed correctly.')
          }
          const errorText = await response.text()
          console.error('API error response:', errorText)
          throw new Error(`Server error: ${response.status} - ${errorText}`)
        }
      } else {
        result = await response.json()
        console.log('QR scan result:', result)
      }

      // Handle successful response
      if (result) {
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
      }
    } catch (error) {
      console.error('QR scan error:', error)
      const errorMsg = error instanceof Error ? error.message : 'Failed to scan QR code'
      setScanResult({ success: false, error: errorMsg })
      showNotification('error', errorMsg)
    } finally {
      setLoading(false)
      setIsProcessing(false)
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
    setIsProcessing(false)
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
                {/* Scanning Frame - Larger and more visible */}
                <div className={`absolute inset-8 border-2 rounded-xl transition-all duration-300 ${
                  scanAnimation ? 'border-green-400 shadow-lg shadow-green-400/50 bg-green-400/10' : 'border-blue-500 shadow-md shadow-blue-500/30'
                }`}>
                  {/* Enhanced Corner Indicators - Larger and more prominent */}
                  <div className={`absolute -top-1 -left-1 w-12 h-12 border-t-4 border-l-4 rounded-tl-xl transition-colors duration-300 ${
                    scanAnimation ? 'border-green-400' : 'border-blue-500'
                  }`}></div>
                  <div className={`absolute -top-1 -right-1 w-12 h-12 border-t-4 border-r-4 rounded-tr-xl transition-colors duration-300 ${
                    scanAnimation ? 'border-green-400' : 'border-blue-500'
                  }`}></div>
                  <div className={`absolute -bottom-1 -left-1 w-12 h-12 border-b-4 border-l-4 rounded-bl-xl transition-colors duration-300 ${
                    scanAnimation ? 'border-green-400' : 'border-blue-500'
                  }`}></div>
                  <div className={`absolute -bottom-1 -right-1 w-12 h-12 border-b-4 border-r-4 rounded-br-xl transition-colors duration-300 ${
                    scanAnimation ? 'border-green-400' : 'border-blue-500'
                  }`}></div>
                  
                  {/* Animated Scanning Line */}
                  {scanning && !scanAnimation && (
                    <div className="absolute inset-0 overflow-hidden rounded-xl">
                      <div className="absolute w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-80 animate-pulse" 
                           style={{
                             top: '50%',
                             animation: 'scan-line 2s ease-in-out infinite'
                           }}>
                      </div>
                      {/* Crosshair center indicator */}
                      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                        <div className="w-8 h-8 border-2 border-blue-500 rounded-full bg-blue-500/20 animate-ping"></div>
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-4 h-4 border-2 border-blue-500 rounded-full"></div>
                      </div>
                    </div>
                  )}
                  
                  {/* Success Animation */}
                  {scanAnimation && (
                    <div className="absolute inset-0 bg-green-400/20 rounded-xl animate-pulse">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center">
                          <CheckCircle className="w-20 h-20 text-green-400 animate-bounce mx-auto mb-2" />
                          <div className="text-green-400 font-semibold text-lg">QR Code Detected!</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Enhanced Instructions */}
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="bg-black/80 text-white text-sm px-4 py-3 rounded-xl text-center backdrop-blur-sm">
                    <div className="flex items-center justify-center space-x-2">
                      <Scan className="w-4 h-4" />
                      <span className="font-medium">
                        {scanning ? 'Position QR code within the frame' : 'Camera initializing...'}
                      </span>
                    </div>
                    {scanning && (
                      <div className="text-xs text-gray-300 mt-1">
                        Hold steady for automatic detection
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Camera Status Indicator */}
                <div className="absolute top-4 right-4">
                  <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                    isProcessing
                      ? 'bg-blue-500/80 text-white'
                      : scanning 
                        ? 'bg-green-500/80 text-white' 
                        : 'bg-yellow-500/80 text-white'
                  }`}>
                    {isProcessing ? '● PROCESSING' : scanning ? '● SCANNING' : '● STARTING'}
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
                  setLoading(true)
                  try {
                    console.log('Manual scan attempt...')
                    showNotification('success', 'Attempting manual scan...')
                    
                    // Try multiple scan attempts for better reliability
                    let result = null
                    for (let attempt = 0; attempt < 3 && !result; attempt++) {
                      try {
                        result = await scannerRef.current.decodeOnceFromVideoDevice(undefined, videoRef.current)
                        if (result) break
                      } catch (attemptError) {
                        console.log(`Manual scan attempt ${attempt + 1} failed:`, attemptError instanceof Error ? attemptError.message : 'Unknown error')
                        if (attempt < 2) {
                          await new Promise(resolve => setTimeout(resolve, 200)) // Wait 200ms between attempts
                        }
                      }
                    }
                    
                    if (result) {
                      const qrText = result.getText()
                      console.log('Manual scan result:', qrText)
                      
                      // Check for duplicate manual scans
                      if (lastScannedRef.current === qrText) {
                        showNotification('error', 'Same QR code already scanned recently')
                        return
                      }
                      
                      // Set processing state immediately
                      setIsProcessing(true)
                      lastScannedRef.current = qrText
                      setQrData(qrText)
                      showNotification('success', 'Manual scan successful!')
                      
                      // Stop camera and process
                      stopCamera()
                      handleScan(qrText)
                      
                      // Clear the last scanned QR after 3 seconds
                      if (scanTimeoutRef.current) {
                        clearTimeout(scanTimeoutRef.current)
                      }
                      scanTimeoutRef.current = setTimeout(() => {
                        lastScannedRef.current = null
                      }, 3000)
                    } else {
                      showNotification('error', 'No QR code detected - try adjusting camera position')
                    }
                  } catch (manualError) {
                    console.log('Manual scan failed:', manualError)
                    showNotification('error', 'Manual scan failed - ensure QR code is clearly visible')
                  } finally {
                    setLoading(false)
                  }
                }
              }}
              disabled={loading}
            >
              <Scan className="w-4 h-4 mr-2" />
              {loading ? 'Scanning...' : 'Manual Scan'}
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
          <div className="flex flex-wrap gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                console.log('Scanner debug info:', {
                  scannerExists: !!scannerRef.current,
                  videoExists: !!videoRef.current,
                  cameraActive,
                  scanning,
                  isProcessing,
                  videoReadyState: videoRef.current?.readyState,
                  videoSrcObject: !!videoRef.current?.srcObject,
                  streamActive: streamRef.current?.active,
                  lastScanned: lastScannedRef.current
                })
                showNotification('success', 'Scanner debug info logged to console')
              }}
            >
              Scanner Debug
            </Button>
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
                showNotification('error', 'Test QR loaded - This will show "Invalid registration" (expected)')
              }}
            >
              Load Test QR (Invalid)
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={async () => {
                try {
                  setLoading(true)
                  const response = await fetch('/api/test-qr')
                  
                  if (!response.ok) {
                    const result = await response.json()
                    console.error('Test QR error details:', result)
                    
                    if (response.status === 404) {
                      showNotification('error', result.error || 'No valid registrations found')
                      if (result.debug) {
                        console.log('Debug info:', result.debug)
                      }
                      return
                    }
                    throw new Error(result.error || `Server error: ${response.status}`)
                  }
                  
                  const result = await response.json()
                  console.log('Valid QR generated:', result)
                  setQrData(result.qrData)
                  showNotification('success', `Valid test QR loaded for: ${result.eventTitle}`)
                } catch (error) {
                  console.error('Test QR error:', error)
                  const errorMsg = error instanceof Error ? error.message : 'Cannot generate valid test QR - API error'
                  showNotification('error', errorMsg)
                } finally {
                  setLoading(false)
                }
              }}
              disabled={loading}
            >
              Load Valid QR
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={async () => {
                try {
                  setLoading(true)
                  const response = await fetch('/api/debug-db')
                  
                  if (response.ok) {
                    const result = await response.json()
                    console.log('Database status:', result)
                    
                    const { counts } = result
                    const message = `DB Status: ${counts.events} events, ${counts.registrations} registrations, ${counts.profiles} profiles`
                    showNotification('success', message)
                    
                    if (counts.events === 0) {
                      showNotification('error', 'No events found - create an event first')
                    } else if (counts.registrations === 0) {
                      showNotification('error', 'No registrations found - register for an event first')
                    }
                  } else {
                    showNotification('error', 'Database check failed')
                  }
                } catch (error) {
                  console.error('Database check error:', error)
                  showNotification('error', 'Database check failed')
                } finally {
                  setLoading(false)
                }
              }}
              disabled={loading}
            >
              Check DB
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
                  videoElement: !!videoRef.current,
                  videoSrc: videoRef.current?.srcObject,
                  streamTracks: streamRef.current?.getTracks().map(t => ({
                    kind: t.kind,
                    enabled: t.enabled,
                    readyState: t.readyState
                  }))
                })
                showNotification('success', 'Debug info logged to console')
              }}
            >
              Debug Info
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={async () => {
                try {
                  setLoading(true)
                  console.log('Testing API connectivity...')
                  
                  // Test health endpoint first
                  try {
                    const healthResponse = await fetch('/api/health')
                    if (healthResponse.ok) {
                      const healthData = await healthResponse.json()
                      console.log('Health check:', healthData)
                    }
                  } catch (healthError) {
                    console.log('Health check failed:', healthError)
                  }
                  
                  // Test GET endpoint
                  const getResponse = await fetch('/api/scan-qr')
                  console.log('GET /api/scan-qr status:', getResponse.status)
                  
                  if (getResponse.ok) {
                    const getResult = await getResponse.json()
                    console.log('GET response:', getResult)
                  } else {
                    console.error('GET failed with status:', getResponse.status)
                    showNotification('error', `API GET failed: ${getResponse.status}`)
                    return
                  }
                  
                  // Test POST endpoint with sample data
                  const testData = JSON.stringify({
                    eventId: 'test',
                    userId: 'test',
                    registrationId: 'test'
                  })
                  
                  const postResponse = await fetch('/api/scan-qr', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ qr_data: testData })
                  })
                  
                  console.log('POST /api/scan-qr status:', postResponse.status)
                  const postResult = await postResponse.text()
                  console.log('POST response:', postResult)
                  
                  // Determine overall API status
                  if (getResponse.ok) {
                    if (postResponse.status === 404 && postResult.includes('Invalid registration')) {
                      showNotification('success', '✅ API is working! POST returns "Invalid registration" as expected for test data.')
                    } else if (postResponse.ok) {
                      showNotification('success', '✅ API is fully functional!')
                    } else {
                      showNotification('error', `API GET works but POST failed: ${postResponse.status}`)
                    }
                  }
                  
                } catch (error) {
                  console.error('API test error:', error)
                  showNotification('error', `API test failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
                } finally {
                  setLoading(false)
                }
              }}
              disabled={loading}
            >
              Test API
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={async () => {
                if (!qrData.trim()) {
                  showNotification('error', 'Please enter or scan QR data first')
                  return
                }
                
                try {
                  setLoading(true)
                  const response = await fetch('/api/debug-qr', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ qr_data: qrData })
                  })
                  
                  const result = await response.json()
                  console.log('QR Debug Result:', result)
                  
                  if (result.matches?.exact) {
                    showNotification('success', `✅ Valid QR! Found registration for ${result.matches.exact.userName}`)
                  } else if (result.matches?.byId) {
                    showNotification('error', `❌ ID exists but event/user mismatch. Expected: ${result.scannedData.eventId}/${result.scannedData.userId}, Found: ${result.matches.byId.eventId}/${result.matches.byId.userId}`)
                  } else {
                    showNotification('error', `❌ No matching registration found. Total registrations: ${result.totalRegistrations}`)
                  }
                  
                } catch (error) {
                  console.error('QR debug error:', error)
                  showNotification('error', 'Debug failed')
                } finally {
                  setLoading(false)
                }
              }}
              disabled={loading || !qrData.trim()}
            >
              Debug QR
            </Button>
          </div>
        </div>

        <div className="text-xs text-gray-500 mt-4 space-y-1">
          <p><strong>How to use:</strong> Point camera at a QR code for automatic scanning, or paste QR data manually above.</p>
          <p><strong>Testing:</strong> Generate a real QR code by registering for an event first. Test QR data will show &quot;Invalid registration&quot;.</p>
          <p><strong>Troubleshooting:</strong> Use &quot;Test API&quot; to verify connectivity. &quot;Invalid registration&quot; errors are normal for test data. Camera issues can be fixed by refreshing the page.</p>
        </div>
      </CardContent>
      
      {/* CSS for scanning animation */}
      <style jsx>{`
        @keyframes scan-line {
          0% { 
            top: 10%; 
            opacity: 0.8;
            transform: scaleX(0.8);
          }
          50% { 
            opacity: 1;
            transform: scaleX(1);
          }
          100% { 
            top: 90%; 
            opacity: 0.8;
            transform: scaleX(0.8);
          }
        }
      `}</style>
    </Card>
  )
}