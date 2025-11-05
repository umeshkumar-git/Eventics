import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { requireAdminAuth } from '@/lib/auth-api'

export async function GET(request: NextRequest) {
  try {
    console.log('=== Storage Debug ===')
    
    // Check authentication
    const authResult = await requireAdminAuth(request)
    
    if ('error' in authResult) {
      return NextResponse.json({
        step: 'authentication',
        error: authResult.error
      }, { status: authResult.status })
    }
    
    const { user } = authResult
    console.log('User:', user.email, user.id)
    
    // Check buckets
    const { data: buckets, error: bucketError } = await supabase.storage.listBuckets()
    
    if (bucketError) {
      return NextResponse.json({
        step: 'bucket_list',
        error: bucketError.message,
        details: bucketError
      }, { status: 500 })
    }
    
    // Check if event-posters bucket exists
    const posterBucket = buckets?.find(b => b.name === 'event-posters')
    
    if (!posterBucket) {
      return NextResponse.json({
        step: 'bucket_check',
        error: 'event-posters bucket not found',
        availableBuckets: buckets?.map(b => b.name) || []
      }, { status: 404 })
    }
    
    // Try to list files in the bucket (this will test read permissions)
    const { data: files, error: listError } = await supabase.storage
      .from('event-posters')
      .list('posters', { limit: 1 })
    
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email
      },
      bucket: {
        name: posterBucket.name,
        id: posterBucket.id,
        public: posterBucket.public
      },
      permissions: {
        canList: !listError,
        listError: listError?.message || null
      },
      availableBuckets: buckets.map(b => ({ name: b.name, public: b.public })),
      message: 'Storage debug complete'
    })
    
  } catch (error) {
    console.error('Storage debug error:', error)
    return NextResponse.json({
      step: 'unknown',
      error: 'Storage debug failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}