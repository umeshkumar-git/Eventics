import { NextResponse } from 'next/server'

export async function GET() {
  try {
    console.log('=== Simple Debug Started ===')
    
    // Test 1: Basic response
    const step1 = { step: 1, message: 'Basic response works' }
    console.log('Step 1:', step1)
    
    // Test 2: Environment variables
    const envCheck = {
      step: 2,
      hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasSupabaseKey: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      supabaseUrlLength: process.env.NEXT_PUBLIC_SUPABASE_URL?.length || 0
    }
    console.log('Step 2:', envCheck)
    
    // Test 3: Try importing supabase
    let supabaseImportError = null
    try {
      const { supabase } = await import('@/lib/supabase')
      console.log('Step 3: Supabase import successful')
    } catch (error) {
      supabaseImportError = error instanceof Error ? error.message : 'Unknown import error'
      console.error('Step 3: Supabase import failed:', supabaseImportError)
    }
    
    // Test 4: Try importing auth
    let authImportError = null
    try {
      const { getCurrentUser } = await import('@/lib/auth')
      console.log('Step 4: Auth import successful')
    } catch (error) {
      authImportError = error instanceof Error ? error.message : 'Unknown auth import error'
      console.error('Step 4: Auth import failed:', authImportError)
    }
    
    return NextResponse.json({
      success: true,
      checks: {
        basicResponse: true,
        environment: envCheck,
        supabaseImport: supabaseImportError ? { error: supabaseImportError } : { success: true },
        authImport: authImportError ? { error: authImportError } : { success: true }
      },
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('Simple debug error:', error)
    return NextResponse.json({
      error: 'Simple debug failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
}