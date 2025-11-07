import { NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export async function getServerUser(request: NextRequest) {
  try {
    // Get the authorization header
    const authHeader = request.headers.get('authorization')
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '')
      
      // Create a Supabase client with the token
      const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        global: {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      })
      
      const { data: { user }, error } = await supabase.auth.getUser(token)
      if (error) throw error
      return user
    }
    
    // Try to get session from cookies
    const cookieHeader = request.headers.get('cookie')
    if (cookieHeader) {
      // Parse cookies to get session
      const cookies = Object.fromEntries(
        cookieHeader.split('; ').map(cookie => {
          const [key, value] = cookie.split('=')
          return [key, decodeURIComponent(value)]
        })
      )
      
      // Look for Supabase session cookies
      const accessToken = cookies['sb-access-token'] || cookies['supabase-auth-token']
      if (accessToken) {
        const supabase = createClient(supabaseUrl, supabaseAnonKey)
        const { data: { user }, error } = await supabase.auth.getUser(accessToken)
        if (error) throw error
        return user
      }
    }
    
    return null
  } catch (error) {
    console.error('Server auth error:', error)
    return null
  }
}

export async function getServerUserProfile(request: NextRequest) {
  try {
    const user = await getServerUser(request)
    if (!user) return null
    
    // Get the authorization header to create authenticated client
    const authHeader = request.headers.get('authorization')
    let supabase
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '')
      supabase = createClient(supabaseUrl, supabaseAnonKey, {
        global: {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      })
    } else {
      supabase = createClient(supabaseUrl, supabaseAnonKey)
    }
    
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    
    if (error) throw error
    return { user, profile }
  } catch (error) {
    console.error('Server profile error:', error)
    return null
  }
}

export async function requireAdmin(request: NextRequest) {
  const result = await getServerUserProfile(request)
  
  if (!result) {
    return { error: 'Unauthorized', status: 401 }
  }
  
  if (result.profile.role !== 'admin') {
    return { error: 'Admin access required', status: 403 }
  }
  
  return { user: result.user, profile: result.profile }
}