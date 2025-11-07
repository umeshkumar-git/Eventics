import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { StorageService } from '@/lib/storage'
import { requireAdminAuth } from '@/lib/auth-api'

export async function GET() {
  return NextResponse.json({
    message: 'Debug poster endpoint is working',
    methods: ['GET', 'POST'],
    timestamp: new Date().toISOString()
  })
}

export async function POST(request: NextRequest) {
  try {
    console.log('=== Poster Upload Debug ===')
    
    // Step 1: Check authentication
    console.log('Step 1: Checking authentication...')
    const authResult = await requireAdminAuth(request)
    
    if ('error' in authResult) {
      console.log('Auth failed:', authResult.error)
      return NextResponse.json({
        step: 'authentication',
        error: authResult.error,
        status: authResult.status
      }, { status: authResult.status })
    }
    
    console.log('Auth successful:', authResult.user.email)
    
    // Step 2: Parse form data
    console.log('Step 2: Parsing form data...')
    const formData = await request.formData()
    const file = formData.get('poster') as File
    const eventId = formData.get('eventId') as string || 'test-event-id'
    
    if (!file) {
      console.log('No file provided')
      return NextResponse.json({
        step: 'file_validation',
        error: 'No file provided'
      }, { status: 400 })
    }
    
    console.log('File received:', {
      name: file.name,
      size: file.size,
      type: file.type
    })
    
    // Step 3: Validate file
    console.log('Step 3: Validating file...')
    const validation = StorageService.validateImageFile(file)
    if (!validation.valid) {
      console.log('File validation failed:', validation.error)
      return NextResponse.json({
        step: 'file_validation',
        error: validation.error
      }, { status: 400 })
    }
    
    console.log('File validation passed')
    
    // Step 4: Check storage bucket
    console.log('Step 4: Checking storage bucket...')
    try {
      const { data: buckets, error: bucketError } = await supabase.storage.listBuckets()
      console.log('Available buckets:', buckets?.map(b => b.name))
      
      if (bucketError) {
        console.log('Bucket list error:', bucketError)
      }
    } catch (error) {
      console.log('Bucket check failed:', error)
    }
    
    // Step 5: Test upload
    console.log('Step 5: Testing upload...')
    try {
      const { url, path } = await StorageService.uploadPoster(file, eventId, authResult.supabase)
      console.log('Upload successful:', { url, path })
      
      return NextResponse.json({
        success: true,
        steps: [
          'authentication ✓',
          'file_parsing ✓',
          'file_validation ✓',
          'bucket_check ✓',
          'upload ✓'
        ],
        result: { url, path },
        user: authResult.user.email,
        file: {
          name: file.name,
          size: file.size,
          type: file.type
        }
      })
      
    } catch (uploadError) {
      console.log('Upload failed:', uploadError)
      return NextResponse.json({
        step: 'upload',
        error: uploadError instanceof Error ? uploadError.message : 'Upload failed',
        details: uploadError
      }, { status: 500 })
    }
    
  } catch (error) {
    console.error('Debug poster error:', error)
    return NextResponse.json({
      step: 'unknown',
      error: 'Debug failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}