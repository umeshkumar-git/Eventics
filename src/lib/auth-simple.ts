import { NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export async function getAuthenticatedUser(request: NextRequest) {
  try {
    // Get the authorization header
    const authHeader = request.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('No auth header found')
      return null
    }
    
    const token = authHeader.replace('Bearer ', '')
    console.log('Token received, length:', token.length)
    
    // Create Supabase client
    const supabase = createClient(supabaseUrl, supabaseAnonKey)
    
    // Verify the JWT token directly
    const { data, error } = await supabase.auth.getUser(token)
    
    if (error) {
      console.error('Token verification failed:', error.message)
      return null
    }
    
    if (!data.user) {
      console.log('No user found in token')
      return null
    }
    
    console.log('User authenticated:', data.user.id)
    return data.user
    
  } catch (error) {
    console.error('Auth error:', error)
    return null
  }
}

export async function isUserAdmin(userId: string) {
  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey)
    
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single()
    
    if (error) {
      console.error('Profile lookup error:', error.message)
      return false
    }
    
    return profile?.role === 'admin'
  } catch (error) {
    console.error('Admin check error:', error)
    return false
  }
}