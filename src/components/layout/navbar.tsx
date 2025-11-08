'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { signOut, getCurrentUser, getUserProfile } from '@/lib/auth'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import dynamic from 'next/dynamic'

const NotificationBell = dynamic(() => import('@/components/notifications/notification-bell').then(mod => ({ default: mod.NotificationBell })), {
  ssr: false,
  loading: () => <div className="w-8 h-8"></div>
})

export function Navbar() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const loadUser = async () => {
      try {
        const currentUser = await getCurrentUser()
        if (currentUser) {
          setUser(currentUser)
          
          // Try to get profile with retry logic
          let retries = 3
          let userProfile = null
          
          while (retries > 0 && !userProfile) {
            try {
              userProfile = await getUserProfile(currentUser.id)
              if (userProfile) {
                setProfile(userProfile)
                break
              }
            } catch (err) {
              console.error('Error loading profile, retrying...', err)
              retries--
              if (retries > 0) {
                await new Promise(resolve => setTimeout(resolve, 1000))
              }
            }
          }
          
          // If still no profile, use user metadata
          if (!userProfile) {
            console.warn('Profile not found, using user metadata')
            setProfile({
              id: currentUser.id,
              email: currentUser.email,
              full_name: currentUser.user_metadata?.full_name || currentUser.email,
              role: 'user'
            })
          }
        }
      } catch (error) {
        console.error('Error loading user:', error)
      }
    }

    loadUser()
  }, [])

  const handleSignOut = async () => {
    try {
      await signOut()
      router.push('/')
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  if (!user) return null

  return (
    <nav className="bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 border-b border-zinc-800/50 backdrop-blur-sm sticky top-0 z-50 shadow-lg animate-fade-in-down">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link href="/dashboard" className="text-2xl font-bold gradient-text hover:scale-105 transition-all duration-200">
              Eventics
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <NotificationBell />
            <span className="text-sm text-gray-400 hidden sm:block font-medium">
              {profile?.full_name || user.email}
            </span>
            {profile?.role === 'admin' && (
              <Link href="/admin">
                <Button 
                  variant="outline" 
                  size="sm"
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 border-0 text-white font-medium shadow-lg hover:shadow-xl transition-all"
                >
                  Admin Panel
                </Button>
              </Link>
            )}
            <Button 
              onClick={handleSignOut} 
              variant="outline" 
              size="sm"
              className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 hover:border-zinc-600 font-medium transition-all"
            >
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    </nav>
  )
}