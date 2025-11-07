import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUserFromCookies } from '@/lib/auth-cookie'
import { createServerClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export async function GET(request: NextRequest) {
  try {
    console.log('=== User Cookie Auth Test Started ===')
    
    const user = await getAuthenticatedUserFromCookies(request)
    
    if (!user) {
      return NextResponse.json({
        error: 'No session found',
        message: 'Please log in first'
      }, { status: 401 })
    }
    
    // Get user profile (no admin requirement)
    const supabase = createServerClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value
          },
          set() {},
          remove() {},
        },
      }
    )
    
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    
    if (error) {
      return NextResponse.json({
        error: 'Profile lookup failed',
        details: error.message,
        userId: user.id
      }, { status: 500 })
    }
    
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email
      },
      profile: {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        role: profile.role
      },
      message: 'Cookie-based user authentication successful',
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('User cookie auth test error:', error)
    return NextResponse.json({
      error: 'User cookie auth test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}