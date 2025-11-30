'use client'

import { useState, useEffect } from 'react'
import { Navbar } from '@/components/layout/navbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { supabase } from '@/lib/supabase'
import { getCurrentUser, getUserProfile } from '@/lib/auth'
import { Plus, Edit, Trash2, QrCode, BarChart3, Send, Image as ImageIcon, MessageSquare } from 'lucide-react'
import Link from 'next/link'
import { AnalyticsCharts } from '@/components/analytics-charts'
import { PosterUpload } from '@/components/admin/poster-upload'
import { BulkNotificationPanel } from '@/components/admin/bulk-notification'
import { FeedbackTable } from '@/components/admin/feedback-table'

interface Event {
  id: string
  title: string
  description: string
  date: string
  time: string
  location: string
  max_participants: number
  poster_url: string | null
  poster_path: string | null
  created_at: string
}

interface Registration {
  id: string
  event_id: string
  user_id: string
  qr_code: string
  attended: boolean
  registered_at: string
  profiles: {
    full_name: string
    email: string
  }
}

export default function AdminPage() {
  const [events, setEvents] = useState<Event[]>([])
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isAnalyticsDialogOpen, setIsAnalyticsDialogOpen] = useState(false)
  const [isPosterDialogOpen, setIsPosterDialogOpen] = useState(false)
  const [isFeedbackDialogOpen, setIsFeedbackDialogOpen] = useState(false)
  const [showBulkNotifications, setShowBulkNotifications] = useState(false)
  const [showFeedback, setShowFeedback] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    max_participants: 50
  })

  useEffect(() => {
    const loadData = async () => {
      try {
        const currentUser = await getCurrentUser()
        if (!currentUser) {
          window.location.href = '/'
          return
        }

        const userProfile = await getUserProfile(currentUser.id)
        if (userProfile.role !== 'admin') {
          window.location.href = '/dashboard'
          return
        }

        setUser(currentUser)
        setProfile(userProfile)
        await loadEvents()

        // Set up real-time subscription for events
        const eventsSubscription = supabase
          .channel('admin-events-changes')
          .on('postgres_changes', 
            { event: '*', schema: 'public', table: 'events' },
            (payload) => {
              console.log('Admin events change received:', payload)
              loadEvents() // Reload events when changes occur
            }
          )
          .subscribe()

        // Set up real-time subscription for registrations
        const registrationsSubscription = supabase
          .channel('admin-registrations-changes')
          .on('postgres_changes', 
            { event: '*', schema: 'public', table: 'registrations' },
            (payload) => {
              console.log('Admin registrations change received:', payload)
              // Reload registrations if we're viewing analytics for an event
              if (selectedEvent) {
                loadRegistrations(selectedEvent.id)
              }
            }
          )
          .subscribe()

        // Cleanup subscriptions on unmount
        return () => {
          eventsSubscription.unsubscribe()
          registrationsSubscription.unsubscribe()
        }
      } catch (error) {
        console.error('Error loading data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const loadEvents = async () => {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error loading events:', error)
      return
    }

    setEvents(data || [])
  }

  const loadRegistrations = async (eventId: string) => {
    const { data, error } = await supabase
      .from('registrations')
      .select(`
        *,
        profiles (
          full_name,
          email
        )
      `)
      .eq('event_id', eventId)

    if (error) {
      console.error('Error loading registrations:', error)
      return
    }

    setRegistrations(data || [])
  }

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      // Use the API route instead of direct database insert to trigger notifications
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          created_by: user.id
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to create event')
      }

      setIsCreateDialogOpen(false)
      setFormData({
        title: '',
        description: '',
        date: '',
        time: '',
        location: '',
        max_participants: 50
      })
      await loadEvents()
    } catch (error) {
      console.error('Error creating event:', error)
      alert('Failed to create event')
    }
  }

  const handleEditEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedEvent) return

    try {
      // Use the API route to trigger notifications
      const response = await fetch(`/api/events/${selectedEvent.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to update event')
      }

      setIsEditDialogOpen(false)
      setSelectedEvent(null)
      await loadEvents()
    } catch (error) {
      console.error('Error updating event:', error)
      alert('Failed to update event')
    }
  }

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm('Are you sure you want to delete this event? All registered users will be notified.')) return

    try {
      // Use the API route to trigger notifications
      const response = await fetch(`/api/events/${eventId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to delete event')
      }

      await loadEvents()
    } catch (error) {
      console.error('Error deleting event:', error)
      alert('Failed to delete event')
    }
  }

  const handleMarkAttendance = async (registrationId: string, attended: boolean) => {
    try {
      const { error } = await supabase
        .from('registrations')
        .update({ attended })
        .eq('id', registrationId)

      if (error) throw error

      // Reload registrations
      if (selectedEvent) {
        await loadRegistrations(selectedEvent.id)
      }
    } catch (error) {
      console.error('Error updating attendance:', error)
      alert('Failed to update attendance')
    }
  }

  const openEditDialog = (event: Event) => {
    setSelectedEvent(event)
    setFormData({
      title: event.title,
      description: event.description,
      date: event.date,
      time: event.time,
      location: event.location,
      max_participants: event.max_participants
    })
    setIsEditDialogOpen(true)
  }

  const openAnalyticsDialog = async (event: Event) => {
    setSelectedEvent(event)
    await loadRegistrations(event.id)
    setIsAnalyticsDialogOpen(true)
  }

  const openPosterDialog = (event: Event) => {
    setSelectedEvent(event)
    setIsPosterDialogOpen(true)
  }

  const openFeedbackDialog = (event: Event) => {
    setSelectedEvent(event)
    setIsFeedbackDialogOpen(true)
  }

  const handlePosterUpdate = (posterUrl: string | null) => {
    if (selectedEvent) {
      // Update the event in the local state
      setEvents(prev => prev.map(event => 
        event.id === selectedEvent.id 
          ? { ...event, poster_url: posterUrl }
          : event
      ))
      
      // Update selected event
      setSelectedEvent(prev => prev ? { ...prev, poster_url: posterUrl } : null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center animate-fade-in-scale">
          <div className="inline-block spinner rounded-full h-16 w-16 border-t-2 border-b-2 border-purple-500 mb-4"></div>
          <p className="text-gray-500 text-lg animate-pulse">Loading admin panel...</p>
        </div>
      </div>
    )
  }

  const getEventStats = () => {
    if (!selectedEvent) return { total: 0, attended: 0 }
    
    const total = registrations.length
    const attended = registrations.filter(r => r.attended).length
    
    return { total, attended }
  }

  return (
    <div className="min-h-screen bg-black">
      <Navbar />
      <div className="max-w-7xl mx-auto py-4 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="mb-6 sm:mb-10 animate-fade-in-down">
          <div className="mb-4">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2">
              Admin Dashboard
            </h1>
            <p className="text-gray-500 text-sm sm:text-base lg:text-lg">Manage events and registrations</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
            <Link href="/admin/scanner" className="flex-1 sm:flex-initial">
              <Button 
                variant="outline"
                className="w-full sm:w-auto bg-zinc-900 border-zinc-800 text-white hover:bg-zinc-800 text-xs sm:text-sm"
              >
                <QrCode className="w-4 h-4 mr-2" />
                QR Scanner
              </Button>
            </Link>
            <Button 
              variant="outline"
              onClick={() => setShowBulkNotifications(!showBulkNotifications)}
              className="w-full sm:w-auto bg-zinc-900 border-zinc-800 text-white hover:bg-zinc-800 text-xs sm:text-sm"
            >
              <Send className="w-4 h-4 mr-2" />
              {showBulkNotifications ? 'Hide' : 'Bulk'} Notifications
            </Button>
            <Button 
              variant="outline"
              onClick={() => setShowFeedback(!showFeedback)}
              className="w-full sm:w-auto bg-zinc-900 border-zinc-800 text-white hover:bg-zinc-800 text-xs sm:text-sm"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              {showFeedback ? 'Hide' : 'View'} Feedback
            </Button>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full sm:w-auto bg-white text-black hover:bg-gray-200 text-xs sm:text-sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Event
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto bg-black border-zinc-800 text-white">
                <DialogHeader>
                  <DialogTitle className="text-lg sm:text-xl lg:text-2xl text-white pr-8">Create New Event</DialogTitle>
                  <DialogDescription className="text-xs sm:text-sm text-gray-500">
                    Fill in the details to create a new event.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateEvent} className="space-y-3 sm:space-y-4">
                  <div>
                    <Label htmlFor="title" className="text-gray-400 text-xs sm:text-sm">Title</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                      required
                      className="bg-zinc-900 border-zinc-800 text-white text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description" className="text-gray-400 text-xs sm:text-sm">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      required
                      className="bg-zinc-900 border-zinc-800 text-white text-sm min-h-[80px]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <Label htmlFor="date" className="text-gray-400 text-xs sm:text-sm">Date</Label>
                      <Input
                        id="date"
                        type="date"
                        value={formData.date}
                        onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                        required
                        className="bg-zinc-900 border-zinc-800 text-white text-sm"
                      />
                    </div>
                    <div>
                      <Label htmlFor="time" className="text-gray-400 text-xs sm:text-sm">Time</Label>
                      <Input
                        id="time"
                        type="time"
                        value={formData.time}
                        onChange={(e) => setFormData(prev => ({ ...prev, time: e.target.value }))}
                        required
                        className="bg-zinc-900 border-zinc-800 text-white text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="location" className="text-gray-400 text-xs sm:text-sm">Location</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                      required
                      className="bg-zinc-900 border-zinc-800 text-white text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="max_participants" className="text-gray-400 text-xs sm:text-sm">Max Participants</Label>
                    <Input
                      id="max_participants"
                      type="number"
                      value={formData.max_participants}
                      className="bg-zinc-900 border-zinc-800 text-white text-sm"
                      onChange={(e) => setFormData(prev => ({ ...prev, max_participants: parseInt(e.target.value) }))}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full text-sm">Create Event</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Bulk Notifications Panel */}
        {showBulkNotifications && (
          <div className="mb-6">
            <BulkNotificationPanel />
          </div>
        )}

        {/* Feedback Table */}
        {showFeedback && (
          <div className="mb-6">
            <FeedbackTable />
          </div>
        )}

        <div className="grid gap-4 sm:gap-6">
          {events.map((event, index) => (
            <Card 
              key={event.id} 
              className="bg-zinc-900 border-zinc-800 hover:border-zinc-700 hover:shadow-lg hover:shadow-purple-500/5 transition-all duration-300 grid-item"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <CardHeader className="pb-3 sm:pb-6">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-3 sm:gap-4">
                  <div className="flex-1 w-full">
                    <CardTitle className="text-white text-base sm:text-lg lg:text-xl mb-2">{event.title}</CardTitle>
                    <CardDescription className="text-gray-500 text-xs sm:text-sm line-clamp-2">{event.description}</CardDescription>
                  </div>
                  <div className="flex flex-wrap sm:flex-nowrap gap-2 w-full sm:w-auto sm:flex-shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openPosterDialog(event)}
                      title="Manage Poster"
                      className="flex-1 sm:flex-initial bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 transition-all duration-200 min-w-0"
                    >
                      <ImageIcon className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                      <span className="sm:hidden ml-1.5 text-xs truncate">Poster</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openAnalyticsDialog(event)}
                      className="flex-1 sm:flex-initial bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 transition-all duration-200 min-w-0"
                    >
                      <BarChart3 className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                      <span className="sm:hidden ml-1.5 text-xs truncate">Analytics</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openFeedbackDialog(event)}
                      className="flex-1 sm:flex-initial bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 transition-all duration-200 min-w-0"
                    >
                      <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                      <span className="sm:hidden ml-1.5 text-xs truncate">Feedback</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(event)}
                      className="flex-1 sm:flex-initial bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 transition-all duration-200 min-w-0"
                    >
                      <Edit className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                      <span className="sm:hidden ml-1.5 text-xs truncate">Edit</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteEvent(event.id)}
                      className="flex-1 sm:flex-initial bg-zinc-800 border-zinc-700 text-white hover:bg-red-900/50 hover:border-red-700 transition-all duration-200 min-w-0"
                    >
                      <Trash2 className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                      <span className="sm:hidden ml-1.5 text-xs truncate">Delete</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 text-xs sm:text-sm text-gray-400">
                  <div className="truncate">
                    <span className="font-medium text-white">Date:</span> {new Date(event.date).toLocaleDateString()}
                  </div>
                  <div className="truncate">
                    <span className="font-medium text-white">Time:</span> {event.time}
                  </div>
                  <div className="truncate">
                    <span className="font-medium text-white">Location:</span> {event.location}
                  </div>
                  <div className="truncate">
                    <span className="font-medium text-white">Max:</span> {event.max_participants}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Edit Event Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-[95vw] sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base sm:text-lg pr-8">Edit Event</DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                Update the event details.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEditEvent} className="space-y-3 sm:space-y-4">
              <div>
                <Label htmlFor="edit-title" className="text-xs sm:text-sm">Title</Label>
                <Input
                  id="edit-title"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  required
                  className="text-sm"
                />
              </div>
              <div>
                <Label htmlFor="edit-description" className="text-xs sm:text-sm">Description</Label>
                <Textarea
                  id="edit-description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  required
                  className="text-sm min-h-[80px]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <Label htmlFor="edit-date" className="text-xs sm:text-sm">Date</Label>
                  <Input
                    id="edit-date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                    required
                    className="text-sm"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-time" className="text-xs sm:text-sm">Time</Label>
                  <Input
                    id="edit-time"
                    type="time"
                    value={formData.time}
                    onChange={(e) => setFormData(prev => ({ ...prev, time: e.target.value }))}
                    required
                    className="text-sm"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="edit-location" className="text-xs sm:text-sm">Location</Label>
                <Input
                  id="edit-location"
                  value={formData.location}
                  onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                  required
                  className="text-sm"
                />
              </div>
              <div>
                <Label htmlFor="edit-max-participants" className="text-xs sm:text-sm">Max Participants</Label>
                <Input
                  id="edit-max-participants"
                  type="number"
                  value={formData.max_participants}
                  onChange={(e) => setFormData(prev => ({ ...prev, max_participants: parseInt(e.target.value) }))}
                  required
                  className="text-sm"
                />
              </div>
              <Button type="submit" className="w-full text-sm">Update Event</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* Analytics Dialog */}
        <Dialog open={isAnalyticsDialogOpen} onOpenChange={setIsAnalyticsDialogOpen}>
          <DialogContent className="max-w-[95vw] sm:max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base sm:text-lg">Event Analytics: {selectedEvent?.title}</DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                Registration and attendance statistics with visual insights
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 sm:space-y-6">
              {selectedEvent && (
                <div className="space-y-4 sm:space-y-6">
                  <AnalyticsCharts 
                    registrations={registrations} 
                    event={selectedEvent}
                  />
                </div>
              )}

              <div>
                <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4">Registrations</h3>
                <div className="overflow-x-auto -mx-4 sm:mx-0">
                  <div className="inline-block min-w-full align-middle">
                    <div className="overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-xs sm:text-sm whitespace-nowrap">Name</TableHead>
                            <TableHead className="text-xs sm:text-sm whitespace-nowrap hidden sm:table-cell">Email</TableHead>
                            <TableHead className="text-xs sm:text-sm whitespace-nowrap hidden md:table-cell">Registered At</TableHead>
                            <TableHead className="text-xs sm:text-sm whitespace-nowrap">Status</TableHead>
                            <TableHead className="text-xs sm:text-sm whitespace-nowrap">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {registrations.map((registration) => (
                            <TableRow key={registration.id}>
                              <TableCell className="text-xs sm:text-sm">
                                <div className="max-w-[120px] sm:max-w-none truncate">
                                  {registration.profiles.full_name}
                                </div>
                                <div className="text-[10px] text-gray-500 sm:hidden truncate max-w-[120px]">
                                  {registration.profiles.email}
                                </div>
                              </TableCell>
                              <TableCell className="text-xs sm:text-sm hidden sm:table-cell">
                                <div className="max-w-[150px] truncate">
                                  {registration.profiles.email}
                                </div>
                              </TableCell>
                              <TableCell className="text-xs sm:text-sm hidden md:table-cell whitespace-nowrap">
                                {new Date(registration.registered_at).toLocaleDateString()}
                              </TableCell>
                              <TableCell>
                                <Badge 
                                  variant={registration.attended ? 'default' : 'secondary'}
                                  className="text-[10px] sm:text-xs whitespace-nowrap"
                                >
                                  {registration.attended ? 'Attended' : 'Registered'}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleMarkAttendance(registration.id, !registration.attended)}
                                  className="text-[10px] sm:text-xs whitespace-nowrap px-2 sm:px-3"
                                >
                                  {registration.attended ? 'Absent' : 'Present'}
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Poster Management Dialog */}
        <Dialog open={isPosterDialogOpen} onOpenChange={setIsPosterDialogOpen}>
          <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-base sm:text-lg pr-8">Manage Event Poster</DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                Upload, update, or delete the poster for {selectedEvent?.title}
              </DialogDescription>
            </DialogHeader>
            {selectedEvent && (
              <PosterUpload
                eventId={selectedEvent.id}
                currentPosterUrl={selectedEvent.poster_url}
                onPosterUpdate={handlePosterUpdate}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Event Feedback Dialog */}
        <Dialog open={isFeedbackDialogOpen} onOpenChange={setIsFeedbackDialogOpen}>
          <DialogContent className="max-w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto bg-black border-zinc-800 text-white">
            <DialogHeader>
              <DialogTitle className="text-base sm:text-lg text-white">Feedback: {selectedEvent?.title}</DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-gray-500">
                View feedback submitted by attendees for this event
              </DialogDescription>
            </DialogHeader>
            {selectedEvent && (
              <FeedbackTable eventId={selectedEvent.id} />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}