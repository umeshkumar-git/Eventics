import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getCurrentUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    console.log('=== Session Debug Started ===')
    
    // Check cookies and headers
    const cookies = request.cookies.toString()
    const authHeader = request.headers.get('authorization')
    
    console.log('Cookies present:', !!cookies)
    console.log('Auth header:', !!authHeader)
    
    // Test 1: Try getCurrentUser
    let currentUser
    try {
      currentUser = await getCurrentUser()
      console.log('getCurrentUser result:', currentUser ? 'Found user' : 'No user')
    } catch (error) {
      console.error('getCurrentUser error:', error)
      return NextResponse.json({
        error: 'getCurrentUser failed',
        details: error instanceof Error ? error.message : 'Unknown error',
        step: 'getCurrentUser'
      }, { status: 500 })
    }
    
    if (!currentUser) {
      return NextResponse.json({
        error: 'No user found',
        message: 'Session may have expired or user not logged in',
        hasCookies: !!cookies,
        hasAuthHeader: !!authHeader
      }, { status: 401 })
    }
    
    // Test 2: Try to get profile directly
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', currentUser.id)
      .single()
    
    if (profileError) {
      return NextResponse.json({
        error: 'Profile lookup failed',
        details: profileError.message,
        userId: currentUser.id,
        step: 'profile_lookup'
      }, { status: 500 })
    }
    
    // Test 3: Check admin function
    let isAdminResult
    try {
      const { data: adminCheck, error: adminError } = await supabase
        .rpc('is_admin', { user_id: currentUser.id })
      
      if (adminError) {
        console.error('is_admin function error:', adminError)
        isAdminResult = { error: adminError.message }
      } else {
        isAdminResult = { result: adminCheck }
      }
    } catch (error) {
      isAdminResult = { error: 'Function call failed' }
    }
    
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
      adminCheck: isAdminResult,
      isAdmin: profile.role === 'admin',
      sessionInfo: {
        hasCookies: !!cookies,
        hasAuthHeader: !!authHeader
      },
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('Session debug error:', error)
    return NextResponse.json({
      error: 'Session debug failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 })
  }
}