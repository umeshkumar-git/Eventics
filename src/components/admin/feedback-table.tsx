'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { supabase } from '@/lib/supabase'

interface FeedbackItem {
  id: string
  event_id: string
  user_id: string
  rating: number
  comment: string | null
  created_at: string
  profiles: {
    full_name: string
    email: string
  }
  events: {
    title: string
  }
}

interface Event {
  id: string
  title: string
}

interface FeedbackTableProps {
  eventId?: string
}

export function FeedbackTable({ eventId }: FeedbackTableProps) {
  const [feedback, setFeedback] = useState<FeedbackItem[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [selectedEventId, setSelectedEventId] = useState<string>(eventId || 'all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!eventId) {
      loadEvents()
    }
    loadFeedback()
  }, [eventId])

  useEffect(() => {
    loadFeedback()
  }, [selectedEventId])

  const loadEvents = async () => {
    const { data } = await supabase
      .from('events')
      .select('id, title')
      .order('date', { ascending: false })
    
    setEvents(data || [])
  }

  const loadFeedback = async () => {
    setLoading(true)
    try {
      let query = supabase
        .from('feedback')
        .select(`
          *,
          profiles (full_name, email),
          events (title)
        `)
        .order('created_at', { ascending: false })

      // Use prop eventId if provided, otherwise use selected filter
      const filterEventId = eventId || selectedEventId
      if (filterEventId !== 'all') {
        query = query.eq('event_id', filterEventId)
      }

      const { data, error } = await query

      if (error) throw error
      setFeedback(data || [])
    } catch (error) {
      console.error('Error loading feedback:', error)
    } finally {
      setLoading(false)
    }
  }

  const getAverageRating = () => {
    if (feedback.length === 0) return 0
    const sum = feedback.reduce((acc, f) => acc + f.rating, 0)
    return (sum / feedback.length).toFixed(1)
  }

  const renderStars = (rating: number) => {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating)
  }

  return (
    <Card className="bg-zinc-900 border-zinc-800">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <CardTitle className="text-white text-lg sm:text-xl">Event Feedback</CardTitle>
            <CardDescription className="text-gray-500">
              {feedback.length} responses {(eventId || selectedEventId !== 'all') && `• Average: ${getAverageRating()}/5`}
            </CardDescription>
          </div>
          {!eventId && (
            <Select value={selectedEventId} onValueChange={setSelectedEventId}>
              <SelectTrigger className="w-full sm:w-[200px] bg-zinc-800 border-zinc-700 text-white">
                <SelectValue placeholder="Filter by event" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-800">
                <SelectItem value="all" className="text-white">All Events</SelectItem>
                {events.map((event) => (
                  <SelectItem key={event.id} value={event.id} className="text-white">
                    {event.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8 text-gray-500">Loading feedback...</div>
        ) : feedback.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No feedback submitted yet</div>
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800">
                  <TableHead className="text-gray-400 text-xs sm:text-sm">Event</TableHead>
                  <TableHead className="text-gray-400 text-xs sm:text-sm">User</TableHead>
                  <TableHead className="text-gray-400 text-xs sm:text-sm">Rating</TableHead>
                  <TableHead className="text-gray-400 text-xs sm:text-sm hidden md:table-cell">Comment</TableHead>
                  <TableHead className="text-gray-400 text-xs sm:text-sm hidden sm:table-cell">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {feedback.map((item) => (
                  <TableRow key={item.id} className="border-zinc-800">
                    <TableCell className="text-white text-xs sm:text-sm">
                      <div className="max-w-[100px] sm:max-w-[150px] truncate">
                        {item.events?.title || 'Unknown'}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs sm:text-sm">
                      <div className="text-white truncate max-w-[100px] sm:max-w-none">
                        {item.profiles?.full_name || 'Unknown'}
                      </div>
                      <div className="text-gray-500 text-[10px] sm:text-xs truncate max-w-[100px] sm:max-w-none">
                        {item.profiles?.email}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className="bg-zinc-800 text-yellow-400 border-zinc-700 text-xs">
                        {renderStars(item.rating)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-gray-400 text-xs sm:text-sm hidden md:table-cell">
                      <div className="max-w-[200px] truncate">
                        {item.comment || '-'}
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-500 text-xs hidden sm:table-cell whitespace-nowrap">
                      {new Date(item.created_at).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
