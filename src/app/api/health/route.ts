import { NextResponse } from 'next/server'

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    deployment: {
      vercel: !!process.env.VERCEL,
      vercelUrl: process.env.VERCEL_URL,
      vercelEnv: process.env.VERCEL_ENV
    },
    database: {
      supabaseConfigured: !!(supabaseUrl && supabaseKey && supabaseUrl !== 'https://placeholder.supabase.co'),
      supabaseUrl: supabaseUrl ? `${supabaseUrl.substring(0, 30)}...` : 'NOT SET',
      supabaseKeySet: !!supabaseKey
    },
    apiRoutes: {
      scanQr: '/api/scan-qr',
      testQr: '/api/test-qr',
      health: '/api/health',
      debugDb: '/api/debug-db'
    }
  }
  
  return NextResponse.json(health)
}