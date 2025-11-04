import { NextRequest, NextResponse } from 'next/server'
import { NotificationTriggers } from '@/lib/notification-triggers'
import { getCurrentUser, getUserProfile } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const profile = await getUserProfile(user.id)
    if (profile.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { title, message, type = 'announcement', excludeUserIds = [] } = await request.json()

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 })
    }

    // Send bulk notification
    await NotificationTriggers.sendBulkNotification(
      title,
      message,
      type,
      excludeUserIds
    )

    return NextResponse.json({ 
      success: true, 
      message: 'Bulk notification sent successfully' 
    })
  } catch (error) {
    console.error('Error sending bulk notification:', error)
    return NextResponse.json({ 
      error: 'Failed to send bulk notification' 
    }, { status: 500 })
  }
}