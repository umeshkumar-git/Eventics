import { NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export async function getServerUser(request: NextRequest) {
  try {
    // Create a Supabase client for the server
    const supabase = createClient(supabaseUrl, supabaseAnonKey)
    
    // Get the authorization header
    const authHeader = request.headers.get('authorization')
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '')
      
      // Set the session for this request
      await supabase.auth.setSession({
        access_token: token,
        refresh_token: '' // We don't need refresh token for this operation
      })
      
      const { data: { user }, error } = await supabase.auth.getUser()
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
        const { data: { user }, error } = await supabase.auth.getUser(accessToken)
        if (error) throw error
        return user
      }
    }
    
    // Fallback: try to get user without token (will only work if session is valid)
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error) throw error
    
    return user
  } catch (error) {
    console.error('Server auth error:', error)
    return null
  }
}

export async function getServerUserProfile(request: NextRequest) {
  try {
    const user = await getServerUser(request)
    if (!user) return null
    
    const supabase = createClient(supabaseUrl, supabaseAnonKey)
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