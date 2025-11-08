'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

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
            
            // Scanner is ready to use (no additional configuration needed)
            
            console.log('Starting continuous QR scanning...')
            
            // Start continuous scanning
            await reader.decodeFromVideoDevice(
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
        } catch {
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
    <Card className="w-full max-w-2xl mx-auto bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-all duration-300 shadow-xl">
      <CardHeader className="px-4 sm:px-6 pt-4 sm:pt-6">
        <CardTitle className="text-white text-lg sm:text-xl lg:text-2xl">QR Code Scanner</CardTitle>
        <CardDescription className="text-gray-400 text-xs sm:text-sm">
          Scan participant QR codes to mark attendance
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4 px-4 sm:px-6 pb-4 sm:pb-6">
        {/* Notification Toast */}
        {notification && (
          <div className={`p-3 sm:p-4 rounded-lg border-l-4 animate-fade-in-down ${
            notification.type === 'success' 
              ? 'bg-green-950/50 border-green-500 text-green-400 backdrop-blur-sm' 
              : 'bg-red-950/50 border-red-500 text-red-400 backdrop-blur-sm'
          }`}>
            <div className="flex items-center">
              {notification.type === 'success' ? (
                <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0" />
              )}
              <p className="font-medium text-xs sm:text-sm">{notification.message}</p>
            </div>
          </div>
        )}

        {/* Camera Section */}
        <div className="space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0">
            <Label className="flex items-center text-gray-300 text-xs sm:text-sm">
              <Scan className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
              Camera Scanner
              {scanning && (
                <Badge variant="secondary" className="ml-2 animate-pulse bg-purple-600/20 text-purple-400 border-purple-500/30 text-xs">
                  Scanning...
                </Badge>
              )}
            </Label>
            <div className="flex space-x-2 w-full sm:w-auto">
              {!cameraActive && !cameraLoading ? (
                <Button 
                  onClick={startCamera} 
                  variant="outline" 
                  size="sm"
                  className="flex-1 sm:flex-initial bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 transition-all duration-200 text-xs sm:text-sm"
                >
                  <Camera className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                  Start Camera
                </Button>
              ) : cameraLoading ? (
                <Button 
                  disabled 
                  variant="outline" 
                  size="sm"
                  className="flex-1 sm:flex-initial bg-zinc-800 border-zinc-700 text-gray-400 text-xs sm:text-sm"
                >
                  <div className="w-3 h-3 sm:w-4 sm:h-4 mr-2 spinner rounded-full border-2 border-gray-600 border-t-purple-500"></div>
                  Starting...
                </Button>
              ) : (
                <Button 
                  onClick={stopCamera} 
                  variant="outline" 
                  size="sm"
                  className="flex-1 sm:flex-initial bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 transition-all duration-200 text-xs sm:text-sm"
                >
                  <CameraOff className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                  Stop Camera
                </Button>
              )}
            </div>
          </div>

          {(cameraActive || cameraLoading) && (
            <div className="relative bg-black rounded-lg overflow-hidden border border-zinc-800 shadow-xl animate-fade-in-scale">
              {cameraLoading && (
                <div className="absolute inset-0 bg-zinc-950 flex items-center justify-center z-10 animate-fade-in">
                  <div className="text-center text-white">
                    <div className="w-8 h-8 mx-auto mb-2 spinner rounded-full border-2 border-zinc-700 border-t-purple-500"></div>
                    <p className="text-gray-400">Starting camera...</p>
                  </div>
                </div>
              )}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-64 sm:h-80 bg-zinc-950 rounded-lg object-cover transition-opacity duration-300"
                style={{ minHeight: '256px' }}
                onLoadedMetadata={() => console.log('Video metadata loaded')}
                onCanPlay={() => console.log('Video can play')}
                onError={(e) => console.error('Video error:', e)}
              />
              
              {/* Enhanced Scanning Overlay */}
              <div className="absolute inset-0 rounded-lg pointer-events-none">
                {/* Scanning Frame - Larger and more visible */}
                <div className={`absolute inset-8 border-2 rounded-xl transition-all duration-300 ${
                  scanAnimation ? 'border-green-500 shadow-lg shadow-green-500/50 bg-green-500/10' : 'border-purple-500 shadow-md shadow-purple-500/30'
                }`}>
                  {/* Enhanced Corner Indicators - Larger and more prominent */}
                  <div className={`absolute -top-1 -left-1 w-12 h-12 border-t-4 border-l-4 rounded-tl-xl transition-all duration-300 ${
                    scanAnimation ? 'border-green-500' : 'border-purple-500'
                  }`}></div>
                  <div className={`absolute -top-1 -right-1 w-12 h-12 border-t-4 border-r-4 rounded-tr-xl transition-all duration-300 ${
                    scanAnimation ? 'border-green-500' : 'border-purple-500'
                  }`}></div>
                  <div className={`absolute -bottom-1 -left-1 w-12 h-12 border-b-4 border-l-4 rounded-bl-xl transition-all duration-300 ${
                    scanAnimation ? 'border-green-500' : 'border-purple-500'
                  }`}></div>
                  <div className={`absolute -bottom-1 -right-1 w-12 h-12 border-b-4 border-r-4 rounded-br-xl transition-all duration-300 ${
                    scanAnimation ? 'border-green-500' : 'border-purple-500'
                  }`}></div>
                  
                  {/* Animated Scanning Line */}
                  {scanning && !scanAnimation && (
                    <div className="absolute inset-0 overflow-hidden rounded-xl">
                      <div className="absolute w-full h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent opacity-80 animate-pulse" 
                           style={{
                             top: '50%',
                             animation: 'scan-line 2s ease-in-out infinite'
                           }}>
                      </div>
                      {/* Crosshair center indicator */}
                      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                        <div className="w-8 h-8 border-2 border-purple-500 rounded-full bg-purple-500/20 animate-ping"></div>
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-4 h-4 border-2 border-purple-500 rounded-full"></div>
                      </div>
                    </div>
                  )}
                  
                  {/* Success Animation */}
                  {scanAnimation && (
                    <div className="absolute inset-0 bg-green-500/20 rounded-xl animate-pulse">
                      <div className="absolute inset-0 flex items-center justify-center animate-fade-in-scale">
                        <div className="text-center">
                          <CheckCircle className="w-20 h-20 text-green-500 animate-bounce mx-auto mb-2" />
                          <div className="text-green-500 font-semibold text-lg">QR Code Detected!</div>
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
                <div className="absolute top-4 right-4 animate-fade-in">
                  <div className={`px-3 py-1 rounded-full text-xs font-medium backdrop-blur-sm transition-all duration-300 ${
                    isProcessing
                      ? 'bg-purple-500/80 text-white'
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
            <div className="p-4 bg-red-950/50 border border-red-800 rounded-lg backdrop-blur-sm animate-fade-in-up">
              <div className="flex items-center">
                <XCircle className="w-5 h-5 text-red-500 mr-2" />
                <p className="text-sm text-red-400">{cameraError}</p>
              </div>
            </div>
          )}
        </div>



        {cameraActive && (
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 animate-fade-in-up">
            <Button 
              onClick={async () => {
                if (scannerRef.current && videoRef.current) {
                  setLoading(true)
                  try {
                    showNotification('success', 'Scanning QR code...')
                    
                    // Try multiple scan attempts for better reliability
                    let result = null
                    for (let attempt = 0; attempt < 3 && !result; attempt++) {
                      try {
                        result = await scannerRef.current.decodeOnceFromVideoDevice(undefined, videoRef.current)
                        if (result) break
                      } catch {
                        if (attempt < 2) {
                          await new Promise(resolve => setTimeout(resolve, 200))
                        }
                      }
                    }
                    
                    if (result) {
                      const qrText = result.getText()
                      
                      // Check for duplicate scans
                      if (lastScannedRef.current === qrText) {
                        showNotification('error', 'Same QR code already scanned recently')
                        return
                      }
                      
                      // Process the QR code
                      setIsProcessing(true)
                      lastScannedRef.current = qrText
                      setQrData(qrText)
                      showNotification('success', 'QR code detected!')
                      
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
                  } catch {
                    showNotification('error', 'Scan failed - ensure QR code is clearly visible')
                  } finally {
                    setLoading(false)
                  }
                }
              }}
              disabled={loading}
              className="flex-1 bg-white text-black hover:bg-gray-200 transition-all duration-200 text-xs sm:text-sm"
            >
              <Scan className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
              {loading ? 'Scanning...' : 'Scan QR Code'}
            </Button>
            <Button 
              variant="outline" 
              onClick={resetScanner}
              className="flex-1 sm:flex-initial bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 transition-all duration-200 text-xs sm:text-sm"
            >
              <RotateCcw className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
              Reset
            </Button>
          </div>
        )}

        {scanResult && (
          <div className="mt-4 p-4 rounded-lg border border-zinc-800 bg-zinc-950/50 backdrop-blur-sm animate-fade-in-up">
            {scanResult.success ? (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Badge className="bg-green-600/20 text-green-400 border-green-500/30">Success</Badge>
                  {scanResult.already_attended && (
                    <Badge className="bg-yellow-600/20 text-yellow-400 border-yellow-500/30">Already Attended</Badge>
                  )}
                </div>
                <div>
                  <p className="font-medium text-white">{scanResult.participant}</p>
                  <p className="text-sm text-gray-400">{scanResult.event}</p>
                </div>
                {scanResult.already_attended ? (
                  <p className="text-sm text-yellow-400">
                    This participant was already marked as attended.
                  </p>
                ) : (
                  <p className="text-sm text-green-400">
                    Attendance marked successfully!
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <Badge className="bg-red-600/20 text-red-400 border-red-500/30">Error</Badge>
                <p className="text-sm text-red-400">{scanResult.error}</p>
              </div>
            )}
          </div>
        )}

        <div className="text-xs sm:text-sm text-gray-400 mt-3 sm:mt-4 p-2 sm:p-3 bg-zinc-950/50 rounded-lg border border-zinc-800">
          <p><strong className="text-white">How to use:</strong> Start the camera and click &quot;Scan QR Code&quot; when pointing at a QR code.</p>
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