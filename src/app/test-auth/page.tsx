'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'
import { LoginForm } from '@/components/auth/login-form'

export default function TestAuthPage() {
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const testToken = async () => {
    setLoading(true)
    try {
      // Get the current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      
      if (sessionError) {
        setResult({ error: 'Session error', details: sessionError.message })
        return
      }
      
      if (!session) {
        setResult({ error: 'No session found', message: 'Please log in first' })
        return
      }
      
      console.log('Session found:', !!session)
      console.log('Access token:', session.access_token?.substring(0, 20) + '...')
      
      // Test the token with our debug endpoint
      const response = await fetch('/api/debug-token', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      })
      
      const data = await response.json()
      setResult({ 
        status: response.status,
        data,
        sessionInfo: {
          hasSession: !!session,
          hasAccessToken: !!session.access_token,
          tokenLength: session.access_token?.length || 0
        }
      })
      
    } catch (error) {
      setResult({ 
        error: 'Test failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      })
    } finally {
      setLoading(false)
    }
  }

  const testSimpleAuth = async () => {
    setLoading(true)
    try {
      // Get the current session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      
      if (sessionError) {
        setResult({ error: 'Session error', details: sessionError.message })
        return
      }
      
      if (!session) {
        setResult({ error: 'No session found', message: 'Please log in first' })
        return
      }
      
      // Test the simple auth endpoint
      const response = await fetch('/api/test-simple-auth', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      })
      
      const data = await response.json()
      setResult({ 
        status: response.status,
        data,
        endpoint: 'simple-auth'
      })
      
    } catch (error) {
      setResult({ 
        error: 'Simple auth test failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      })
    } finally {
      setLoading(false)
    }
  }

  const testCookieAuth = async () => {
    setLoading(true)
    try {
      // Test the cookie auth endpoint (should work after proper login)
      const response = await fetch('/api/test-cookie-auth')
      
      const data = await response.json()
      setResult({ 
        status: response.status,
        data,
        endpoint: 'cookie-auth (admin required)'
      })
      
    } catch (error) {
      setResult({ 
        error: 'Cookie auth test failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      })
    } finally {
      setLoading(false)
    }
  }

  const testUserAuth = async () => {
    setLoading(true)
    try {
      // Test the user cookie auth endpoint (should work for any authenticated user)
      const response = await fetch('/api/test-user-auth')
      
      const data = await response.json()
      setResult({ 
        status: response.status,
        data,
        endpoint: 'user-cookie-auth'
      })
      
    } catch (error) {
      setResult({ 
        error: 'User cookie auth test failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      })
    } finally {
      setLoading(false)
    }
  }

  const testStorageDebug = async () => {
    setLoading(true)
    try {
      // Get the current session
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        setResult({ error: 'No session found', message: 'Please log in first' })
        return
      }
      
      // Test storage permissions
      const response = await fetch('/api/debug-storage', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      })
      
      const data = await response.json()
      setResult({ 
        status: response.status,
        data,
        endpoint: 'storage-debug'
      })
      
    } catch (error) {
      setResult({ 
        error: 'Storage debug test failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      })
    } finally {
      setLoading(false)
    }
  }

  const testEventPosters = async () => {
    setLoading(true)
    try {
      // Check which events have posters
      const response = await fetch('/api/debug-event-posters')
      
      const data = await response.json()
      setResult({ 
        status: response.status,
        data,
        endpoint: 'event-posters-debug'
      })
      
    } catch (error) {
      setResult({ 
        error: 'Event posters debug failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      })
    } finally {
      setLoading(false)
    }
  }

  const testDebugCookies = async () => {
    setLoading(true)
    try {
      // Test what cookies are being sent
      const response = await fetch('/api/debug-cookies')
      
      const data = await response.json()
      setResult({ 
        status: response.status,
        data,
        endpoint: 'debug-cookies'
      })
      
    } catch (error) {
      setResult({ 
        error: 'Cookie debug test failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      })
    } finally {
      setLoading(false)
    }
  }

  const testLogin = async () => {
    setLoading(true)
    try {
      // Test login with cookie setting - you need to provide real credentials
      const email = prompt('Enter your email:')
      const password = prompt('Enter your password:')
      
      if (!email || !password) {
        setResult({ error: 'Email and password required' })
        setLoading(false)
        return
      }
      
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password })
      })
      
      const data = await response.json()
      setResult({ 
        status: response.status,
        data,
        message: 'Login test - cookies should now be set'
      })
      
    } catch (error) {
      setResult({ 
        error: 'Login test failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      })
    } finally {
      setLoading(false)
    }
  }

  const testSimpleUpload = async () => {
    setLoading(true)
    try {
      // Create a test image file (1x1 pixel PNG)
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      const ctx = canvas.getContext('2d')
      ctx!.fillStyle = '#FF0000'
      ctx!.fillRect(0, 0, 1, 1)
      
      // Convert canvas to blob
      canvas.toBlob(async (blob) => {
        if (!blob) {
          setResult({ error: 'Failed to create test image' })
          setLoading(false)
          return
        }
        
        const testFile = new File([blob], 'test-poster.png', { type: 'image/png' })
        const formData = new FormData()
        formData.append('poster', testFile)
        
        try {
          // Test the simple upload endpoint first
          const response = await fetch('/api/test-upload', {
            method: 'POST',
            body: formData
          })
          
          const data = await response.json()
          setResult({ 
            status: response.status,
            data,
            message: 'Simple upload test (no auth required)'
          })
          
        } catch (error) {
          setResult({ 
            error: 'Simple upload test failed', 
            details: error instanceof Error ? error.message : 'Unknown error' 
          })
        } finally {
          setLoading(false)
        }
      }, 'image/png')
      
    } catch (error) {
      setResult({ 
        error: 'Upload test failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      })
      setLoading(false)
    }
  }

  const testPosterUpload = async () => {
    setLoading(true)
    try {
      // Get the current session
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        setResult({ error: 'No session found', message: 'Please log in first' })
        return
      }
      
      // Create a test image file (1x1 pixel PNG)
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      const ctx = canvas.getContext('2d')
      ctx!.fillStyle = '#FF0000'
      ctx!.fillRect(0, 0, 1, 1)
      
      // Convert canvas to blob
      canvas.toBlob(async (blob) => {
        if (!blob) {
          setResult({ error: 'Failed to create test image' })
          setLoading(false)
          return
        }
        
        const testFile = new File([blob], 'test-poster.png', { type: 'image/png' })
        const formData = new FormData()
        formData.append('poster', testFile)
        formData.append('eventId', 'test-event-123')
        
        try {
          // Test the debug poster endpoint
          const response = await fetch('/api/debug-poster', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${session.access_token}`
            },
            body: formData
          })
          
          const data = await response.json()
          setResult({ 
            status: response.status,
            data,
            message: 'Poster debug test with generated image'
          })
          
        } catch (error) {
          setResult({ 
            error: 'Poster debug test failed', 
            details: error instanceof Error ? error.message : 'Unknown error' 
          })
        } finally {
          setLoading(false)
        }
      }, 'image/png')
      
    } catch (error) {
      setResult({ 
        error: 'Poster test failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      })
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <LoginForm onSuccess={() => setResult({ message: 'Login successful! You can now test cookie auth.' })} />
          </div>
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Authentication Tests</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
            <div className="flex space-x-4 flex-wrap gap-2">
              <Button onClick={testToken} disabled={loading}>
                Test Token Auth
              </Button>
              <Button onClick={testSimpleAuth} disabled={loading}>
                Test Simple Auth
              </Button>
              <Button onClick={testLogin} disabled={loading} variant="outline">
                Test Login (Set Cookies)
              </Button>
              <Button onClick={testDebugCookies} disabled={loading} variant="secondary">
                Debug Cookies
              </Button>
              <Button onClick={testUserAuth} disabled={loading}>
                Test User Cookie Auth
              </Button>
              <Button onClick={testCookieAuth} disabled={loading} variant="destructive">
                Test Admin Cookie Auth
              </Button>
              <Button onClick={testStorageDebug} disabled={loading} variant="outline">
                Debug Storage Permissions
              </Button>
              <Button onClick={testSimpleUpload} disabled={loading} variant="secondary">
                Test Simple Upload
              </Button>
              <Button onClick={testPosterUpload} disabled={loading}>
                Debug Poster Upload
              </Button>
              <Button onClick={testEventPosters} disabled={loading} variant="outline">
                Check Event Posters
              </Button>
            </div>
            
            {result && (
              <div className="mt-4 p-4 bg-gray-100 rounded-lg">
                <pre className="text-sm overflow-auto">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}