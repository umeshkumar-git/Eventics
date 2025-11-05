import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json({
    message: 'Upload test endpoint is working',
    timestamp: new Date().toISOString()
  })
}

export async function POST(request: NextRequest) {
  try {
    console.log('=== Simple Upload Test ===')
    
    // Check if we can parse form data
    const formData = await request.formData()
    const file = formData.get('poster') as File
    
    if (!file) {
      return NextResponse.json({
        error: 'No file provided',
        received: Array.from(formData.keys())
      }, { status: 400 })
    }
    
    return NextResponse.json({
      success: true,
      file: {
        name: file.name,
        size: file.size,
        type: file.type
      },
      message: 'File received successfully (no upload attempted)'
    })
    
  } catch (error) {
    console.error('Simple upload test error:', error)
    return NextResponse.json({
      error: 'Test failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}