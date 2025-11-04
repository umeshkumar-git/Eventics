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
          const userProfile = await getUserProfile(currentUser.id)
          setProfile(userProfile)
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
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/dashboard" className="text-xl font-bold text-blue-600">
              Eventics
            </Link>
          </div>
          <div className="flex items-center space-x-4">
            <NotificationBell />
            <span className="text-sm text-gray-700">
              Welcome, {profile?.full_name || user.email}
            </span>
            {profile?.role === 'admin' && (
              <Link href="/admin">
                <Button variant="outline" size="sm">
                  Admin Panel
                </Button>
              </Link>
            )}
            <Button onClick={handleSignOut} variant="outline" size="sm">
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    </nav>
  )
}