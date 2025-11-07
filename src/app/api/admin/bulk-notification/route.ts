import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { requireAdmin } from '@/lib/auth-server'
import { EmailService, EmailTemplates } from '@/lib/email'

export async function POST(request: NextRequest) {
  try {
    // Check authentication and admin role
    const authResult = await requireAdmin(request)
    
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      )
    }

    // Check if supabaseAdmin is available
    if (!supabaseAdmin) {
      console.error('Supabase admin client not configured')
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      )
    }

    const { title, message } = await request.json()

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 })
    }

    // Get all users with email using admin client to bypass RLS
    const { data: users, error: usersError } = await supabaseAdmin
      .from('profiles')
      .select('id, email, full_name')

    if (usersError) {
      console.error('Error fetching users:', usersError)
      throw usersError
    }

    if (!users || users.length === 0) {
      return NextResponse.json({ error: 'No users found' }, { status: 404 })
    }

    // Create in-app notifications for all users
    const notifications = users.map(user => ({
      user_id: user.id,
      type: 'event_reminder',
      title: title.trim(),
      message: message.trim()
    }))

    // Insert notifications using admin client to bypass RLS
    const { error: insertError } = await supabaseAdmin
      .from('notifications')
      .insert(notifications)

    if (insertError) {
      console.error('Error inserting notifications:', insertError)
      throw insertError
    }

    console.log(`✅ Sent in-app notifications to ${users.length} users`)

    // Send email notifications in background (don't wait)
    const emailTemplate = EmailTemplates.bulkNotification(title.trim(), message.trim())
    const emails = users.map(user => ({
      to: user.email,
      subject: emailTemplate.subject,
      html: emailTemplate.html
    }))

    EmailService.sendBulkEmails(emails).catch(err => 
      console.error('❌ Error sending bulk emails:', err)
    )

    return NextResponse.json({
      success: true,
      message: `Bulk notification sent to ${users.length} users (in-app and email)`,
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