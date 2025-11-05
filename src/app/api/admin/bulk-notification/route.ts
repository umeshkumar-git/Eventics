import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getCurrentUser } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    // Check authentication and admin role
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { title, message, type } = await request.json()

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 })
    }

    // Get all user IDs
    const { data: users, error: usersError } = await supabase
      .from('profiles')
      .select('id')

    if (usersError) {
      throw usersError
    }

    if (!users || users.length === 0) {
      return NextResponse.json({ error: 'No users found' }, { status: 404 })
    }

    // Create notifications for all users
    const notifications = users.map(user => ({
      user_id: user.id,
      type: 'announcement', // Map to existing notification type
      title: title.trim(),
      message: message.trim(),
      data: { 
        bulk_type: type,
        sent_by: 'admin'
      }
    }))

    const { error: insertError } = await supabase
      .from('notifications')
      .insert(notifications)

    if (insertError) {
      throw insertError
    }

    return NextResponse.json({
      success: true,
      message: `Bulk notification sent to ${users.length} users`,
      count: users.length
    })

  } catch (error) {
    console.error('Error sending bulk notification:', error)
    return NextResponse.json(
      { error: 'Failed to send bulk notification' },
      { status: 500 }
    )
  }
}