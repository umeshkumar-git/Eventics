import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { getPublicSupabaseConfig, getSupabaseServiceRoleKey } from './env'

let cachedAdminClient: SupabaseClient | null = null

/**
 * Returns a server-only Supabase admin client configured with the service role key.
 * Returns null if required server credentials are not configured so callers fail closed.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (typeof window !== 'undefined') {
    throw new Error('Security violation: supabase-admin must only be used on the server')
  }

  if (cachedAdminClient) {
    return cachedAdminClient
  }

  const serviceRoleKey = getSupabaseServiceRoleKey()
  if (!serviceRoleKey) {
    return null
  }

  try {
    const { url } = getPublicSupabaseConfig()
    cachedAdminClient = createClient(url, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
    return cachedAdminClient
  } catch {
    return null
  }
}
