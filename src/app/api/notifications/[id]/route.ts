import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-server'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth(request)
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const { id } = await params
    const { action } = await request.json()

    if (action === 'mark_read') {
      const { error } = await authResult.supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', id)
        .eq('user_id', authResult.user.id)

      if (!error) {
        return NextResponse.json({ success: true })
      }
      return NextResponse.json({ error: 'Failed to mark as read' }, { status: 500 })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch {
    console.error('Error updating notification')
    return NextResponse.json({ error: 'Failed to update notification' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireAuth(request)
    if ('error' in authResult) {
      return NextResponse.json({ error: authResult.error }, { status: authResult.status })
    }

    const { id } = await params
    const { error } = await authResult.supabase
      .from('notifications')
      .delete()
      .eq('id', id)
      .eq('user_id', authResult.user.id)

    if (!error) {
      return NextResponse.json({ success: true })
    }
    return NextResponse.json({ error: 'Failed to delete notification' }, { status: 500 })
  } catch {
    console.error('Error deleting notification')
    return NextResponse.json({ error: 'Failed to delete notification' }, { status: 500 })
  }
}
