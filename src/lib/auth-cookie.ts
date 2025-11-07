import { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export async function getAuthenticatedUserFromCookies(request: NextRequest) {
  try {
    console.log('=== Cookie Auth Debug ===')
    
    // Debug: Check what cookies we have
    const allCookies = request.cookies.getAll()
    const authCookies = allCookies.filter(cookie => 
      cookie.name.includes('auth-token') || cookie.name.startsWith('sb-')
    )
    console.log('Auth cookies found:', authCookies.map(c => ({ name: c.name, hasValue: !!c.value })))
    
    // Create a Supabase client configured to use cookies
    const supabase = createServerClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        cookies: {
          get(name: string) {
            const cookie = request.cookies.get(name)
            console.log(`Cookie get: ${name} = ${cookie ? 'found' : 'not found'}`)
            return cookie?.value
          },
          set() {
            // We don't need to set cookies in API routes
          },
          remove() {
            // We don't need to remove cookies in API routes
          },
        },
      }
    )

    const { data: { user }, error } = await supabase.auth.getUser()
    
    if (error) {
      console.error('Cookie auth error:', error.message)
      return null
    }
    
    console.log('User found via cookies:', user ? 'YES' : 'NO')
    return user
  } catch (error) {
    console.error('Cookie auth failed:', error)
    return null
  }
}

export async function requireAdminFromCookies(request: NextRequest) {
  try {
    const user = await getAuthenticatedUserFromCookies(request)
    
    if (!user) {
      return { error: 'No session found', status: 401 }
    }
    
    // Create a Supabase client configured to use cookies for profile lookup
    const supabase = createServerClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value
          },
          set() {
            // We don't need to set cookies in API routes
          },
          remove() {
            // We don't need to remove cookies in API routes
          },
        },
      }
    )
    
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
    
    if (error || !profile) {
      return { error: 'Profile not found', status: 404 }
    }
    
    if (profile.role !== 'admin') {
      return { error: 'Admin access required', status: 403 }
    }
    
    return { user, profile }
  } catch (error) {
    console.error('Admin check failed:', error)
    return { error: 'Authentication failed', status: 500 }
  }
}