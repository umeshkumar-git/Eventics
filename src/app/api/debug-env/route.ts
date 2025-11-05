import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const envVars = {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || 'NOT_SET',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'SET' : 'NOT_SET',
      SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ? 'SET' : 'NOT_SET',
      NODE_ENV: process.env.NODE_ENV || 'NOT_SET'
    }
    
    // Check if we're using placeholder values
    const usingPlaceholders = {
      url: envVars.NEXT_PUBLIC_SUPABASE_URL === 'https://placeholder.supabase.co',
      key: envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY === 'NOT_SET'
    }
    
    return NextResponse.json({
      environment: envVars,
      usingPlaceholders,
      warning: usingPlaceholders.url || usingPlaceholders.key ? 
        'Environment variables not properly configured!' : 
        'Environment variables look good',
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    return NextResponse.json({
      error: 'Environment debug failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}