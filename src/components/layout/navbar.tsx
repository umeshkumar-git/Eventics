'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { signOut, getCurrentUser, getUserProfile } from '@/lib/auth'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { Menu, X } from 'lucide-react'

const NotificationBell = dynamic(() => import('@/components/notifications/notification-bell').then(mod => ({ default: mod.NotificationBell })), {
  ssr: false,
  loading: () => <div className="w-8 h-8"></div>
})

export function Navbar() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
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
            <Link href="/dashboard" className="text-xl sm:text-2xl font-bold gradient-text hover:scale-105 transition-all duration-200">
              Eventics
            </Link>
          </div>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-3 lg:gap-4">
            <NotificationBell />
            <span className="text-sm text-gray-400 hidden lg:block font-medium truncate max-w-[150px]">
              {profile?.full_name || user.email}
            </span>
            {profile?.role === 'admin' && (
              <Link href="/admin">
                <Button 
                  variant="outline" 
                  size="sm"
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 border-0 text-white font-medium shadow-lg hover:shadow-xl transition-all text-xs lg:text-sm"
                >
                  Admin Panel
                </Button>
              </Link>
            )}
            <Button 
              onClick={handleSignOut} 
              variant="outline" 
              size="sm"
              className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 hover:border-zinc-600 font-medium transition-all text-xs lg:text-sm"
            >
              Sign Out
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <NotificationBell />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-white hover:bg-zinc-800"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-zinc-800 animate-fade-in-down">
            <div className="flex flex-col space-y-3">
              <div className="px-3 py-2 text-sm text-gray-400 font-medium truncate">
                {profile?.full_name || user.email}
              </div>
              {profile?.role === 'admin' && (
                <Link href="/admin" onClick={() => setMobileMenuOpen(false)}>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 border-0 text-white font-medium shadow-lg"
                  >
                    Admin Panel
                  </Button>
                </Link>
              )}
              <Button 
                onClick={() => {
                  handleSignOut()
                  setMobileMenuOpen(false)
                }}
                variant="outline" 
                size="sm"
                className="w-full bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 hover:border-zinc-600 font-medium"
              >
                Sign Out
              </Button>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}