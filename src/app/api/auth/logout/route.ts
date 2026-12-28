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

    const { error } = await supabase.auth.signOut()

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Logged out successfully'
    }, {
      status: 200,
      headers: response.headers
    })

  } catch {
    console.error('Logout error')
    return NextResponse.json(
      { error: 'Logout failed' },
      { status: 500 }
    )
  }
}
