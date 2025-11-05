import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const cookies = request.cookies
    const cookieEntries = Array.from(cookies.entries())
    
    return NextResponse.json({
      success: true,
      cookieCount: cookieEntries.length,
      cookies: cookieEntries.map(([name, cookie]) => ({
        name,
        value: cookie.value.substring(0, 50) + (cookie.value.length > 50 ? '...' : ''),
        hasValue: !!cookie.value,
        length: cookie.value.length
      })),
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