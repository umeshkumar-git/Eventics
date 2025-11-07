import { NextRequest, NextResponse } from 'next/server'
import { authenticateRequest } from '@/lib/auth-api'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    
    console.log('Auth header:', authHeader ? 'Present' : 'Missing')
    console.log('Auth header value:', authHeader?.substring(0, 20) + '...')
    
    if (!authHeader) {
      return NextResponse.json({
        error: 'No authorization header found',
        headers: Object.fromEntries(request.headers.entries()),
        message: 'Make sure to include Authorization: Bearer {token} header'
      }, { status: 401 })
    }
    
    const authResult = await authenticateRequest(request)
    
    if ('error' in authResult) {
      return NextResponse.json({
        error: authResult.error,
        authHeader: authHeader?.substring(0, 20) + '...',
        message: 'Token authentication failed'
      }, { status: authResult.status })
    }
    
    return NextResponse.json({
      success: true,
      message: 'Token authentication successful',
      user: {
        id: authResult.user.id,
        email: authResult.user.email
      },
      profile: {
        role: authResult.profile.role,
        full_name: authResult.profile.full_name
      },
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    return NextResponse.json({
      error: 'Debug token failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}