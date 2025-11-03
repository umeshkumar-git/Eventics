import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { checkAdminRole } from '@/lib/rls-helpers'

export async function POST(request: NextRequest) {
  try {
    const { userId, targetUserId } = await request.json()

    // Verify the requesting user is an admin
    const isAdmin = await checkAdminRole(userId)
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized: Admin role required' }, { status: 403 })
    }

    // Promote the target user to admin
    const { error } = await supabase
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', targetUserId)

    if (error) {
      return NextResponse.json({ error: 'Failed to promote user' }, { status: 500 })
    }

    return NextResponse.json({ success: true, message: 'User promoted to admin successfully' })
  } catch (error) {
    console.error('Error promoting user:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}