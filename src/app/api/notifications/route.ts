import { NextRequest, NextResponse } from 'next/server'
import { NotificationType } from '@/lib/notifications'
import { requireAuth } from '@/lib/auth-server'

export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAuth(request)
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const { searchParams } = new URL(request.url)
    const parsedLimit = parseInt(searchParams.get('limit') || '20', 10)
    const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 20
    const unreadOnly = searchParams.get('unread_only') === 'true'

    let query = authResult.supabase
      .from('notifications')
      .select('*')
      .eq('user_id', authResult.user.id)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (unreadOnly) {
      query = query.eq('read', false)
    }

    const { data, error } = await query
    if (error) throw error

    return NextResponse.json(data || [])
  } catch {
    console.error('Error fetching notifications')
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAuth(request)
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const { type, title, message, target_user_id } = await request.json()

    if (!type || !title || !message) {
      return NextResponse.json({ error: 'Missing required notification fields' }, { status: 400 })
    }

    if (target_user_id && target_user_id !== authResult.user.id && authResult.profile.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const userId = authResult.profile.role === 'admin' && target_user_id
      ? target_user_id
      : authResult.user.id

    const { data: notification, error } = await authResult.supabase
      .from('notifications')
      .insert({
        user_id: userId,
        type: type as NotificationType,
        title,
        message,
        read: false
      })
      .select()
      .single()

    if (error || !notification) {
      return NextResponse.json({ error: 'Failed to create notification' }, { status: 500 })
    }

    return NextResponse.json(notification)
  } catch {
    console.error('Error creating notification')
    return NextResponse.json({ error: 'Failed to create notification' }, { status: 500 })
  }
}
