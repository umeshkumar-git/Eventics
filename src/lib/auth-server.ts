import { NextRequest } from 'next/server'
import { createClient, SupabaseClient, User } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { getPublicSupabaseConfig } from './env'

export type AuthContext = {
  user: User
  profile: {
    id: string
    email: string
    full_name: string
    role: 'admin' | 'user'
    created_at?: string
  }
  supabase: SupabaseClient
}

export type AuthError = {
  error: string
  status: number
}

async function createRequestSupabaseClient(request: NextRequest): Promise<{
  supabase: SupabaseClient
  token?: string
}> {
  const { url, anonKey } = getPublicSupabaseConfig()

  const authHeader = request.headers.get('authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim()
    if (token) {
      const supabase = createClient(url, anonKey, {
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      })
      return { supabase, token }
    }
  }

  const cookieStore = await cookies()
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Ignore cookie writes in contexts where response cookies cannot be mutated
        }
      },
    },
  })

  return { supabase }
}

export async function getServerUser(request: NextRequest): Promise<User | null> {
  try {
    const { supabase, token } = await createRequestSupabaseClient(request)
    const { data: { user }, error } = token
      ? await supabase.auth.getUser(token)
      : await supabase.auth.getUser()

    if (error || !user) return null
    return user
  } catch (error) {
    console.error('Server auth error:', error instanceof Error ? error.message : 'Authentication failed')
    return null
  }
}

export async function getServerUserProfile(request: NextRequest): Promise<AuthContext | null> {
  try {
    const { supabase, token } = await createRequestSupabaseClient(request)
    const { data: { user }, error: userError } = token
      ? await supabase.auth.getUser(token)
      : await supabase.auth.getUser()

    if (userError || !user) return null

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, created_at')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) return null
    return { user, profile, supabase }
  } catch (error) {
    console.error('Server profile error:', error instanceof Error ? error.message : 'Profile lookup failed')
    return null
  }
}

export async function requireAuth(request: NextRequest): Promise<AuthContext | AuthError> {
  try {
    getPublicSupabaseConfig()
  } catch {
    return { error: 'Server configuration error', status: 500 }
  }

  const result = await getServerUserProfile(request)
  if (!result) {
    return { error: 'Unauthorized', status: 401 }
  }
  return result
}

export async function requireAdmin(request: NextRequest): Promise<AuthContext | AuthError> {
  const result = await requireAuth(request)
  if ('error' in result) {
    return result
  }

  if (result.profile.role !== 'admin') {
    return { error: 'Admin access required', status: 403 }
  }

  return result
}
