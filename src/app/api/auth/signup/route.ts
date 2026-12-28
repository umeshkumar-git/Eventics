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

    const { email, password, fullName } = await request.json()

    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: 'Email, password, and full name are required' },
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

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    })

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }

    // Ensure profile is created (in case trigger fails)
    if (data.user) {
      try {
        await new Promise(resolve => setTimeout(resolve, 500))

        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', data.user.id)
          .single()

        if (!existingProfile) {
          const { error: profileError } = await supabase
            .from('profiles')
            .insert({
              id: data.user.id,
              email: email,
              full_name: fullName,
              role: 'user'
            })

          if (profileError) {
            console.error('Error creating profile')
          }
        }
      } catch {
        console.error('Error checking/creating profile')
      }
    }

    return NextResponse.json({
      success: true,
      user: data.user,
      session: data.session,
      message: data.user?.email_confirmed_at
        ? 'Account created successfully'
        : 'Account created. Please check your email to confirm your account.'
    }, {
      status: 200,
      headers: response.headers
    })

  } catch {
    console.error('Signup error')
    return NextResponse.json(
      { error: 'Signup failed' },
      { status: 500 }
    )
  }
}
