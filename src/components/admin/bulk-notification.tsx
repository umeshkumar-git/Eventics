'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Send, Users, AlertCircle, CheckCircle } from 'lucide-react'

export function BulkNotificationPanel() {
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [type, setType] = useState<'announcement' | 'maintenance' | 'update'>('announcement')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)

  const handleSendNotification = async () => {
    if (!title.trim() || !message.trim()) {
      setResult({ success: false, message: 'Please fill in both title and message' })
      return
    }

    setSending(true)
    setResult(null)

    try {
      // Get the current session
      const { supabase } = await import('@/lib/supabase')
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        setResult({ success: false, message: 'No active session. Please log in again.' })
        return
      }

      const response = await fetch('/api/admin/bulk-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          type
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setResult({ success: true, message: 'Bulk notification sent successfully!' })
        setTitle('')
        setMessage('')
      } else {
        setResult({ success: false, message: data.error || 'Failed to send notification' })
      }
    } catch {
      setResult({ success: false, message: 'Network error occurred' })
    } finally {
      setSending(false)
    }
  }

  const getTypeInfo = (notificationType: string) => {
    switch (notificationType) {
      case 'announcement':
        return { color: 'bg-blue-100 text-blue-800', icon: '📢', description: 'General announcements and updates' }
      case 'maintenance':
        return { color: 'bg-orange-100 text-orange-800', icon: '🔧', description: 'System maintenance and downtime notices' }
      case 'update':
        return { color: 'bg-green-100 text-green-800', icon: '🆕', description: 'Feature updates and improvements' }
      default:
        return { color: 'bg-gray-100 text-gray-800', icon: '📝', description: 'General notification' }
    }
  }

  const typeInfo = getTypeInfo(type)

  return (
    <Card>
      <CardHeader className="px-4 sm:px-6 pt-4 sm:pt-6">
        <CardTitle className="flex items-center text-base sm:text-lg">
          <Users className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
          Email Notifications
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          Send notifications to all users in the system
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4 px-4 sm:px-6 pb-4 sm:pb-6">
        {/* Result Message */}
        {result && (
          <div className={`p-3 sm:p-4 rounded-lg border ${
            result.success 
              ? 'bg-green-50 border-green-200 text-green-700' 
              : 'bg-red-50 border-red-200 text-red-700'
          }`}>
            <div className="flex items-center">
              {result.success ? (
                <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0" />
              )}
              <p className="font-medium text-xs sm:text-sm">{result.message}</p>
            </div>
          </div>
        )}

        {/* Notification Type */}
        <div className="space-y-2">
          <Label htmlFor="type" className="text-xs sm:text-sm">Notification Type</Label>
          <Select value={type} onValueChange={(value: any) => setType(value)}>
            <SelectTrigger className="text-xs sm:text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="announcement">
                <div className="flex items-center text-xs sm:text-sm">
                  <span className="mr-2">📢</span>
                  Announcement
                </div>
              </SelectItem>
              <SelectItem value="maintenance">
                <div className="flex items-center text-xs sm:text-sm">
                  <span className="mr-2">🔧</span>
                  Maintenance
                </div>
              </SelectItem>
              <SelectItem value="update">
                <div className="flex items-center text-xs sm:text-sm">
                  <span className="mr-2">🆕</span>
                  Update
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
            <Badge className={`${typeInfo.color} text-xs w-fit`}>
              {typeInfo.icon} {type.charAt(0).toUpperCase() + type.slice(1)}
            </Badge>
            <span className="text-xs sm:text-sm text-gray-600">{typeInfo.description}</span>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <Label htmlFor="title" className="text-xs sm:text-sm">Notification Title</Label>
          <Input
            id="title"
            placeholder="Enter notification title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            className="text-sm"
          />
          <div className="text-xs text-gray-500 text-right">
            {title.length}/100 characters
          </div>
        </div>

        {/* Message */}
        <div className="space-y-2">
          <Label htmlFor="message" className="text-xs sm:text-sm">Notification Message</Label>
          <Textarea
            id="message"
            placeholder="Enter your message here..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            maxLength={500}
            className="text-sm"
          />
          <div className="text-xs text-gray-500 text-right">
            {message.length}/500 characters
          </div>
        </div>

        {/* Preview */}
        {(title || message) && (
          <div className="space-y-2">
            <Label className="text-xs sm:text-sm">Preview</Label>
            <div className="p-3 sm:p-4 bg-gray-50 rounded-lg border">
              <div className="flex items-start space-x-2 sm:space-x-3">
                <div className="text-xl sm:text-2xl flex-shrink-0">{typeInfo.icon}</div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-gray-900 text-xs sm:text-sm truncate">
                    {title || 'Notification Title'}
                  </h4>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1 line-clamp-2">
                    {message || 'Notification message will appear here...'}
                  </p>
                  <p className="text-[10px] sm:text-xs text-gray-400 mt-1 sm:mt-2">
                    Just now
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Send Button */}
        <Button 
          onClick={handleSendNotification}
          disabled={sending || !title.trim() || !message.trim()}
          className="w-full text-xs sm:text-sm"
        >
          {sending ? (
            <>
              <div className="w-3 h-3 sm:w-4 sm:h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              Sending...
            </>
          ) : (
            <>
              <Send className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
              Send to All Users
            </>
          )}
        </Button>

        {/* Warning */}
        <div className="text-xs bg-yellow-50 border border-yellow-200 rounded-lg p-2 sm:p-3">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-3 h-3 sm:w-4 sm:h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div className="text-gray-500">
              <p className="font-medium text-yellow-800">Important:</p>
              <p className="text-[10px] sm:text-xs">This will send notifications to ALL users in the system. Make sure your message is clear and relevant to everyone.</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}