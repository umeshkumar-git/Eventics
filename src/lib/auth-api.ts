import { NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export async function authenticateRequest(request: NextRequest) {
  try {
    // Get the authorization header
    const authHeader = request.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { error: 'No authorization header', status: 401 }
    }
    
    const token = authHeader.replace('Bearer ', '')
    
    // Create a new Supabase client with the token
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    })
    
    // Get the user
    const { data: { user }, error: userError } = await supabase.auth.getUser(token)
    
    if (userError || !user) {
      console.error('User authentication failed:', userError)
      return { error: 'Invalid token', status: 401 }
    }
    
    // Get the user's profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    
    if (profileError || !profile) {
      console.error('Profile lookup failed:', profileError)
      return { error: 'Profile not found', status: 404 }
    }
    
    return {
      user,
      profile,
      supabase // Return the authenticated client
    }
    
  } catch (error) {
    console.error('Authentication error:', error)
    return { error: 'Authentication failed', status: 500 }
  }
}

export async function requireAdminAuth(request: NextRequest) {
  const authResult = await authenticateRequest(request)
  
  if ('error' in authResult) {
    return authResult
  }
  
  if (authResult.profile.role !== 'admin') {
    return { error: 'Admin access required', status: 403 }
  }
  
  return authResult
}