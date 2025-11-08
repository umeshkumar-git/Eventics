'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signIn, signUp } from '@/lib/auth'
import { useRouter } from 'next/navigation'

export function AuthForm() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      if (isLogin) {
        console.log('Attempting login...')
        const result = await signIn(email, password)
        console.log('Login result:', result)
        router.push('/dashboard')
      } else {
        const result = await signUp(email, password, fullName)
        
        if (result.user) {
          // Try to create profile via API as backup
          try {
            await fetch('/api/create-profile', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ full_name: fullName }),
            })
          } catch (profileError) {
            console.error('Profile creation via API failed:', profileError)
          }
          
          router.push('/dashboard')
        }
      }
    } catch (err: any) {
      console.error('Auth error:', err)
      console.error('Error details:', {
        message: err.message,
        status: err.status,
        statusText: err.statusText
      })
      setError(err.message || 'Authentication failed. Please check your credentials and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-zinc-950 via-zinc-900 to-purple-950 p-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-600/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>
      
      <Card className="w-full max-w-md card-enhanced relative z-10 shadow-2xl animate-fade-in-scale">
        <CardHeader className="space-y-3">
          <div className="text-center mb-2 animate-fade-in-down">
            <h1 className="text-5xl font-bold gradient-text mb-2">
              Eventics
            </h1>
            <p className="text-sm text-gray-400">Event Management Made Simple</p>
          </div>
          <CardTitle className="text-2xl text-white text-center font-bold animate-fade-in-up animate-delay-100">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </CardTitle>
          <CardDescription className="text-gray-400 text-center animate-fade-in-up animate-delay-200">
            {isLogin ? 'Sign in to access your events' : 'Join Eventics today and never miss an event'}
          </CardDescription>
        </CardHeader>
        <CardContent className="animate-fade-in-up animate-delay-300">
          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-gray-300 font-medium">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="John Doe"
                  className="input-enhanced h-12"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-300 font-medium">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="input-enhanced h-12"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-300 font-medium">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="input-enhanced h-12"
              />
            </div>
            {error && (
              <div className="text-red-400 text-sm bg-red-950/30 border border-red-800/50 rounded-lg p-4 backdrop-blur-sm">
                <strong>Error:</strong> {error}
              </div>
            )}
            <Button 
              type="submit" 
              className="w-full btn-primary h-12 text-lg font-semibold" 
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Loading...
                </span>
              ) : (
                isLogin ? 'Sign In' : 'Create Account'
              )}
            </Button>
          </form>
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-gray-400 hover:text-purple-400 transition-colors font-medium"
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}