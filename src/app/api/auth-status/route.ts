import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { getPublicSupabaseConfig } from '@/lib/env'

export async function GET() {
  try {
    let url: string
    let anonKey: string
    try {
      const cfg = getPublicSupabaseConfig()
      url = cfg.url
      anonKey = cfg.anonKey
    } catch {
      return NextResponse.json(
        { authenticated: false, error: 'Server configuration error' },
        { status: 500 }
      )
    }

    const cookieStore = await cookies()

    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        },
      },
    })

    // Get the current user from the session
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError) {
      return NextResponse.json({
        authenticated: false,
        error: 'Failed to get user',
      })
    }

    if (!user) {
      return NextResponse.json({
        authenticated: false,
        message: 'No user session found - you need to log in'
      })
    }

    // Try to get the user's profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({
        authenticated: true,
        user: {
          id: user.id,
          email: user.email
        },
        message: 'User authenticated but profile not found'
      })
    }

    return NextResponse.json({
      authenticated: true,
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
      isAdmin: profile.role === 'admin',
      message: 'User authenticated and profile found'
    })

  } catch {
    return NextResponse.json({
      error: 'Auth status check failed',
    }, { status: 500 })
  }
}
