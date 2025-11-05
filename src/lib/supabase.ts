import { createClient } from '@supabase/supabase-js'
import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

// Runtime check for production
if (typeof window !== 'undefined' && supabaseUrl === 'https://placeholder.supabase.co') {
  console.error('Supabase URL not configured. Please set NEXT_PUBLIC_SUPABASE_URL environment variable.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Service role client for server-side operations that bypass RLS
export const supabaseAdmin = supabaseServiceKey 
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null

export function createSupabaseClient() {
    return createBrowserClient(supabaseUrl, supabaseAnonKey)
}

export type Database = {
    public: {
        Tables: {
            events: {
                Row: {
                    id: string
                    title: string
                    description: string
                    date: string
                    time: string
                    location: string
                    max_participants: number
                    poster_url: string | null
                    poster_path: string | null
                    created_at: string
                    updated_at: string
                    created_by: string
                }
                Insert: {
                    id?: string
                    title: string
                    description: string
                    date: string
                    time: string
                    location: string
                    max_participants: number
                    poster_url?: string | null
                    poster_path?: string | null
                    created_by: string
                }
                Update: {
                    title?: string
                    description?: string
                    date?: string
                    time?: string
                    location?: string
                    max_participants?: number
                    poster_url?: string | null
                    poster_path?: string | null
                }
            }
            registrations: {
                Row: {
                    id: string
                    event_id: string
                    user_id: string
                    qr_code: string
                    attended: boolean
                    registered_at: string
                }
                Insert: {
                    id?: string
                    event_id: string
                    user_id: string
                    qr_code: string
                    attended?: boolean
                }
                Update: {
                    attended?: boolean
                }
            }
            profiles: {
                Row: {
                    id: string
                    email: string
                    full_name: string
                    role: 'admin' | 'user'
                    created_at: string
                }
                Insert: {
                    id: string
                    email: string
                    full_name: string
                    role?: 'admin' | 'user'
                }
                Update: {
                    full_name?: string
                    role?: 'admin' | 'user'
                }
            }
        }
    }
}