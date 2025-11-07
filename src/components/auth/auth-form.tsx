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
    <div className="min-h-screen flex items-center justify-center bg-black p-4">
      <Card className="w-full max-w-md bg-zinc-900 border-zinc-800 relative z-10">
        <CardHeader className="space-y-3">
          <div className="text-center mb-2">
            <h1 className="text-4xl font-bold text-white mb-2">
              Eventics
            </h1>
          </div>
          <CardTitle className="text-2xl text-white text-center">
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </CardTitle>
          <CardDescription className="text-gray-500 text-center">
            {isLogin ? 'Sign in to access your events' : 'Join Eventics today'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-gray-400">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="bg-black border-zinc-800 text-white placeholder:text-gray-600 focus:border-white"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-400">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-black border-zinc-800 text-white placeholder:text-gray-600 focus:border-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-400">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-black border-zinc-800 text-white placeholder:text-gray-600 focus:border-white"
              />
            </div>
            {error && (
              <div className="text-red-400 text-sm bg-zinc-900 border border-zinc-800 rounded-lg p-3">
                {error}
              </div>
            )}
            <Button 
              type="submit" 
              className="w-full bg-white text-black hover:bg-gray-200 font-medium py-6" 
              disabled={loading}
            >
              {loading ? 'Loading...' : (isLogin ? 'Sign In' : 'Sign Up')}
            </Button>
          </form>
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-gray-400 hover:text-white transition-colors"
            >
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}