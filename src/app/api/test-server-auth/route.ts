import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth-server'

export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAdmin(request)
    
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }
    
    return NextResponse.json({
      success: true,
      message: 'Server-side admin authentication successful',
      user: {
        id: authResult.user.id,
        email: authResult.user.email
      },
      profile: {
        id: authResult.profile.id,
        email: authResult.profile.email,
        full_name: authResult.profile.full_name,
        role: authResult.profile.role
      },
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    return NextResponse.json({
      error: 'Server auth test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}