import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { getPublicSupabaseConfig } from '@/lib/env'

export async function POST(request: NextRequest) {
  try {
    let url: string
    let anonKey: string
    try {
      const cfg = getPublicSupabaseConfig()
      url = cfg.url
      anonKey = cfg.anonKey
    } catch {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 })
    }

    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    const response = NextResponse.json({ success: true })

    // Create a Supabase client configured to use cookies
    const supabase = createServerClient(
      url,
      anonKey,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value
          },
          set(name: string, value: string, options: any) {
            response.cookies.set({
              name,
              value,
              ...options,
            })
          },
          remove(name: string, options: any) {
            response.cookies.set({
              name,
              value: '',
              ...options,
            })
          },
        },
      }
    )

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single()

    if (profileError) {
      console.error('Profile lookup error')
    }

    return NextResponse.json({
      success: true,
      user: data.user,
      session: data.session,
      profile: profile || null,
      message: 'Login successful'
    }, {
      status: 200,
      headers: response.headers
    })

  } catch {
    console.error('Login error')
    return NextResponse.json(
      { error: 'Login failed' },
      { status: 500 }
    )
  }
}
