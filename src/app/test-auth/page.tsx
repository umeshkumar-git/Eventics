'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'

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

  const testPosterUpload = async () => {
    setLoading(true)
    try {
      // Get the current session
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        setResult({ error: 'No session found', message: 'Please log in first' })
        return
      }
      
      // Create a dummy form data (without actual file)
      const formData = new FormData()
      formData.append('test', 'true')
      
      // Test the poster endpoint (this will fail because no file, but should show auth status)
      const response = await fetch('/api/events/test-id/poster', {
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
        message: 'Poster endpoint test (expected to fail due to no file, but should show auth status)'
      })
      
    } catch (error) {
      setResult({ 
        error: 'Poster test failed', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Authentication Test Page</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex space-x-4 flex-wrap gap-2">
              <Button onClick={testToken} disabled={loading}>
                Test Token Auth
              </Button>
              <Button onClick={testSimpleAuth} disabled={loading}>
                Test Simple Auth
              </Button>
              <Button onClick={testPosterUpload} disabled={loading}>
                Test Poster Endpoint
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
  )
}