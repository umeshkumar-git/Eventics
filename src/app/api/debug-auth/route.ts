import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getCurrentUser } from '@/lib/auth'

export async function GET() {
  try {
    console.log('=== Auth Debug Started ===')
    
    // Test 0: Check environment variables
    const hasSupabaseUrl = !!process.env.NEXT_PUBLIC_SUPABASE_URL
    const hasSupabaseKey = !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    
    console.log('Environment check:', { hasSupabaseUrl, hasSupabaseKey })
    
    if (!hasSupabaseUrl || !hasSupabaseKey) {
      return NextResponse.json({
        error: 'Missing environment variables',
        details: {
          hasSupabaseUrl,
          hasSupabaseKey
        },
        step: 'environment_check'
      }, { status: 500 })
    }
    
    // Test 1: Check if we can get current user
    let currentUser
    try {
      currentUser = await getCurrentUser()
      console.log('Current user:', currentUser ? 'Found' : 'Not found')
      console.log('User details:', currentUser ? { id: currentUser.id, email: currentUser.email } : 'None')
    } catch (error) {
      console.error('Error getting current user:', error)
      return NextResponse.json({
        error: 'Failed to get current user',
        details: error instanceof Error ? error.message : 'Unknown error',
        step: 'getCurrentUser'
      }, { status: 500 })
    }

    if (!currentUser) {
      return NextResponse.json({
        error: 'No authenticated user found',
        message: 'User needs to log in',
        step: 'authentication'
      }, { status: 401 })
    }

    // Test 2: Check if user profile exists
    let profile
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .single()

      if (profileError) {
        console.error('Profile error:', profileError)
        return NextResponse.json({
          error: 'Profile not found',
          details: profileError.message,
          userId: currentUser.id,
          step: 'profile_lookup'
        }, { status: 404 })
      }

      profile = profileData
      console.log('Profile found:', profile ? 'Yes' : 'No')
    } catch (error) {
      console.error('Error fetching profile:', error)
      return NextResponse.json({
        error: 'Failed to fetch profile',
        details: error instanceof Error ? error.message : 'Unknown error',
        step: 'profile_fetch'
      }, { status: 500 })
    }

    // Test 3: Check database connection
    try {
      const { data: testData, error: testError } = await supabase
        .from('events')
        .select('id, title')
        .limit(1)

      if (testError) {
        console.error('Database test error:', testError)
        return NextResponse.json({
          error: 'Database connection failed',
          details: testError.message,
          step: 'database_test'
        }, { status: 500 })
      }

      console.log('Database test:', testData ? 'Success' : 'No data')
    } catch (error) {
      console.error('Database connection error:', error)
      return NextResponse.json({
        error: 'Database connection error',
        details: error instanceof Error ? error.message : 'Unknown error',
        step: 'database_connection'
      }, { status: 500 })
    }

    // Test 4: Check if events table has poster fields
    try {
      const { data: schemaTest, error: schemaError } = await supabase
        .from('events')
        .select('id, title, poster_url, poster_path')
        .limit(1)

      if (schemaError) {
        console.error('Schema test error:', schemaError)
        return NextResponse.json({
          error: 'Database schema issue - poster fields may not exist',
          details: schemaError.message,
          step: 'schema_test',
          suggestion: 'Run the add-poster-fields.sql migration'
        }, { status: 500 })
      }

      console.log('Schema test:', 'Poster fields exist')
    } catch (error) {
      console.error('Schema test error:', error)
      return NextResponse.json({
        error: 'Schema validation failed',
        details: error instanceof Error ? error.message : 'Unknown error',
        step: 'schema_validation'
      }, { status: 500 })
    }

    console.log('=== Auth Debug Completed Successfully ===')

    return NextResponse.json({
      success: true,
      user: {
        id: currentUser.id,
        email: currentUser.email
      },
      profile: {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        role: profile.role
      },
      message: 'Authentication and database checks passed',
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Debug endpoint error:', error)
    return NextResponse.json({
      error: 'Debug endpoint failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      step: 'debug_endpoint'
    }, { status: 500 })
  }
}