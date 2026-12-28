import { createClient } from '@supabase/supabase-js'
import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key'

// Runtime check for production (client-side only, never logs credential values)
if (typeof window !== 'undefined' && supabaseUrl === 'https://placeholder.supabase.co') {
  console.error('Supabase URL not configured. Please set NEXT_PUBLIC_SUPABASE_URL environment variable.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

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
                    updated_at?: string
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
            notifications: {
                Row: {
                    id: string
                    user_id: string
                    title: string
                    message: string
                    type: string
                    read: boolean
                    event_id: string | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    title: string
                    message: string
                    type: string
                    read?: boolean
                    event_id?: string | null
                }
                Update: {
                    read?: boolean
                }
            }
            feedback: {
                Row: {
                    id: string
                    event_id: string
                    user_id: string
                    rating: number
                    comment: string | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    event_id: string
                    user_id: string
                    rating: number
                    comment?: string | null
                }
                Update: {
                    rating?: number
                    comment?: string | null
                }
            }
        }
    }
}
