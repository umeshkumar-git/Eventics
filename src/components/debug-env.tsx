'use client'

export function DebugEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  return (
    <div className="p-4 bg-gray-100 rounded-lg text-xs">
      <h3 className="font-bold mb-2">Environment Debug Info:</h3>
      <p><strong>Supabase URL:</strong> {supabaseUrl || 'NOT SET'}</p>
      <p><strong>Supabase Key:</strong> {supabaseKey ? `${supabaseKey.substring(0, 20)}...` : 'NOT SET'}</p>
      <p><strong>App URL:</strong> {process.env.NEXT_PUBLIC_APP_URL || 'NOT SET'}</p>
    </div>
  )
}