import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const cookies = request.cookies
    const cookieNames = ['sb-access-token', 'sb-refresh-token', 'supabase-auth-token']
    
    const cookieData = cookieNames.map(name => {
      const cookie = cookies.get(name)
      return {
        name,
        exists: !!cookie,
        value: cookie?.value ? cookie.value.substring(0, 50) + (cookie.value.length > 50 ? '...' : '') : null,
        hasValue: !!cookie?.value,
        length: cookie?.value?.length || 0
      }
    })
    
    // Also check for any cookies that start with 'sb-' or 'supabase'
    const allCookieNames = cookies.getAll().map(cookie => ({
      name: cookie.name,
      hasValue: !!cookie.value,
      length: cookie.value.length,
      value: cookie.value.substring(0, 30) + (cookie.value.length > 30 ? '...' : '')
    }))
    
    return NextResponse.json({
      success: true,
      cookieCount: allCookieNames.length,
      specificCookies: cookieData,
      allCookies: allCookieNames,
      headers: {
        userAgent: request.headers.get('user-agent'),
        origin: request.headers.get('origin'),
        referer: request.headers.get('referer')
      },
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('Cookie debug error:', error)
    return NextResponse.json({
      error: 'Cookie debug failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}