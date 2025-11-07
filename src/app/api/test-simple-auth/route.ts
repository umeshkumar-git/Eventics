import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser, isUserAdmin } from '@/lib/auth-simple'

export async function GET(request: NextRequest) {
  try {
    console.log('=== Simple Auth Test Started ===')
    
    const user = await getAuthenticatedUser(request)
    
    if (!user) {
      return NextResponse.json({
        error: 'Authentication failed',
        message: 'No valid user found',
        hasAuthHeader: !!request.headers.get('authorization')
      }, { status: 401 })
    }
    
    const isAdmin = await isUserAdmin(user.id)
    
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email
      },
      isAdmin,
      message: isAdmin ? 'Admin user authenticated' : 'Regular user authenticated',
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('Simple auth test error:', error)
    return NextResponse.json({
      error: 'Test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}