import { NextRequest, NextResponse } from 'next/server'
import { requireAdminFromCookies } from '@/lib/auth-cookie'

export async function GET(request: NextRequest) {
  try {
    console.log('=== Cookie Auth Test Started ===')
    
    const authResult = await requireAdminFromCookies(request)
    
    if ('error' in authResult) {
      return NextResponse.json({
        error: authResult.error,
        message: 'Cookie-based authentication failed'
      }, { status: authResult.status })
    }
    
    return NextResponse.json({
      success: true,
      user: {
        id: authResult.user.id,
        email: authResult.user.email
      },
      profile: {
        role: authResult.profile.role
      },
      message: 'Cookie-based admin authentication successful',
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('Cookie auth test error:', error)
    return NextResponse.json({
      error: 'Cookie auth test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}