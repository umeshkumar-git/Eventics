'use client'

import { useState, useEffect } from 'react'
import { Navbar } from '@/components/layout/navbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { supabase } from '@/lib/supabase'
import { getCurrentUser, getAuthHeaders } from '@/lib/auth'
import { generateQRCode, createRegistrationData } from '@/lib/qr-generator'
import { Calendar, MapPin, Users, Clock, MessageSquare, Download } from 'lucide-react'
import { CertificateDownload } from '@/components/certificate-download'
import { FeedbackDialog } from '@/components/feedback-dialog'
import Image from 'next/image'

interface Event {
  id: string
  title: string
  description: string
  date: string
  time: string
  location: string
  max_participants: number
  poster_url: string | null
  created_at: string
}

interface Registration {
  id: string
  event_id: string
  qr_code: string
  attended: boolean
}

interface Feedback {
  id: string
  event_id: string
}

interface UserProfile {
  id: string
  full_name: string
  email: string
  role: 'admin' | 'user'
}

export default function Dashboard() {
  const [events, setEvents] = useState<Event[]>([])
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [user, setUser] = useState<any>(null)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false)
  const [feedbackSubmitted, setFeedbackSubmitted] = useState<Feedback[]>([])
  const [isFeedbackDialogOpen, setIsFeedbackDialogOpen] = useState(false)
  const [feedbackEventId, setFeedbackEventId] = useState<string | null>(null)
  const [feedbackEventTitle, setFeedbackEventTitle] = useState<string>('')

  useEffect(() => {
    const loadData = async () => {
      try {
        const currentUser = await getCurrentUser()
        if (!currentUser) {
          if (typeof window !== 'undefined') {
            window.location.href = '/'
          }
          return
        }
        setUser(currentUser)

        // Load user profile with retry logic
        let profileData = null
        let retries = 3
        
        while (retries > 0 && !profileData) {
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', currentUser.id)
            .single()
          
          if (data) {
            profileData = data
            break
          }
          
          if (error && retries > 1) {
            console.warn('Profile not found, retrying...', error)
            await new Promise(resolve => setTimeout(resolve, 1000))
          }
          
          retries--
        }
        
        if (profileData) {
          setUserProfile(profileData)
        } else {
          // Use user metadata as fallback
          console.warn('Profile not found, using user metadata')
          setUserProfile({
            id: currentUser.id,
            email: currentUser.email || '',
            full_name: currentUser.user_metadata?.full_name || currentUser.email || 'User',
            role: 'user'
          })
        }

        // Load events
        const { data: eventsData, error: eventsError } = await supabase
          .from('events')
          .select('*')
          .order('date', { ascending: true })

        if (eventsError) throw eventsError
        setEvents(eventsData || [])

        // Load user registrations
        const { data: registrationsData, error: registrationsError } = await supabase
          .from('registrations')
          .select('*')
          .eq('user_id', currentUser.id)

        if (registrationsError) throw registrationsError
        setRegistrations(registrationsData || [])

        // Load user's submitted feedback
        const { data: feedbackData } = await supabase
          .from('feedback')
          .select('id, event_id')
          .eq('user_id', currentUser.id)
        
        setFeedbackSubmitted(feedbackData || [])

        // Set up real-time subscriptions
        const eventsSubscription = supabase
          .channel('events-changes')
          .on('postgres_changes', 
            { event: '*', schema: 'public', table: 'events' },
            (payload) => {
              console.log('Events change received:', payload)
              if (payload.eventType === 'INSERT') {
                setEvents(prev => [...prev, payload.new as Event])
              } else if (payload.eventType === 'UPDATE') {
                setEvents(prev => prev.map(event => 
                  event.id === payload.new.id ? payload.new as Event : event
                ))
              } else if (payload.eventType === 'DELETE') {
                setEvents(prev => prev.filter(event => event.id !== payload.old.id))
              }
            }
          )
          .subscribe()

        const registrationsSubscription = supabase
          .channel('registrations-changes')
          .on('postgres_changes',
            { 
              event: '*', 
              schema: 'public', 
              table: 'registrations',
              filter: `user_id=eq.${currentUser.id}`
            },
            (payload) => {
              console.log('Registration change received:', payload)
              if (payload.eventType === 'INSERT') {
                setRegistrations(prev => [...prev, payload.new as Registration])
              } else if (payload.eventType === 'UPDATE') {
                setRegistrations(prev => prev.map(reg => 
                  reg.id === payload.new.id ? payload.new as Registration : reg
                ))
              } else if (payload.eventType === 'DELETE') {
                setRegistrations(prev => prev.filter(reg => reg.id !== payload.old.id))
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

  const handleRegister = async (eventId: string) => {
    if (!user || !userProfile) return

    // Check if user is admin - admins cannot register for events
    if (userProfile.role === 'admin') {
      alert('Admins cannot register for events. Only regular users can register.')
      return
    }

    try {
      // Check if already registered
      const existingRegistration = registrations.find(r => r.event_id === eventId)
      if (existingRegistration) {
        alert('You are already registered for this event')
        return
      }

      // Create registration
      const registrationId = crypto.randomUUID()
      const qrData = createRegistrationData(eventId, user.id, registrationId)
      const qrCode = await generateQRCode(qrData)

      const { error } = await supabase
        .from('registrations')
        .insert({
          id: registrationId,
          event_id: eventId,
          user_id: user.id,
          qr_code: qrCode,
        })

      if (error) throw error

      // Update local state
      setRegistrations(prev => [...prev, {
        id: registrationId,
        event_id: eventId,
        qr_code: qrCode,
        attended: false
      }])

      alert('Successfully registered for the event!')
    } catch (error) {
      console.error('Error registering for event:', error)
      alert('Failed to register for event')
    }
  }

  const isRegistered = (eventId: string) => {
    return registrations.some(r => r.event_id === eventId)
  }

  const getRegistration = (eventId: string) => {
    return registrations.find(r => r.event_id === eventId)
  }

  const isEventPassed = (event: Event) => {
    const eventDateTime = new Date(`${event.date}T${event.time}`)
    return eventDateTime < new Date()
  }

  const hasFeedback = (eventId: string) => {
    return feedbackSubmitted.some(f => f.event_id === eventId)
  }

  const openFeedbackDialog = (eventId: string, eventTitle: string) => {
    setFeedbackEventId(eventId)
    setFeedbackEventTitle(eventTitle)
    setIsFeedbackDialogOpen(true)
  }

  const handleFeedbackSubmit = async (rating: number, comment: string) => {
    if (!feedbackEventId || !user) return

    const authHeaders = await getAuthHeaders()
    const response = await fetch('/api/feedback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      body: JSON.stringify({
        event_id: feedbackEventId,
        user_id: user.id,
        rating,
        comment
      })
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error)
    }

    const data = await response.json()
    setFeedbackSubmitted(prev => [...prev, { id: data.feedback.id, event_id: feedbackEventId }])
  }

  const downloadQRCode = (qrCode: string, eventTitle: string) => {
    const link = document.createElement('a')
    link.href = qrCode
    link.download = `${eventTitle.replace(/\s+/g, '-')}-QR.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-purple-950 flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-600/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>
        <div className="text-center animate-fade-in-scale relative z-10">
          <div className="inline-block spinner rounded-full h-16 w-16 border-t-2 border-b-2 border-purple-500 mb-4"></div>
          <p className="text-gray-500 text-lg animate-pulse">Loading events...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-purple-950 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-600/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>
      <Navbar />
      <div className="max-w-7xl mx-auto py-4 sm:py-8 px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="mb-6 sm:mb-10 animate-fade-in-down">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2">
            Event Dashboard
          </h1>
          <p className="text-gray-500 text-sm sm:text-base lg:text-lg">Discover and register for upcoming events</p>
        </div>

        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event, index) => {
            const registration = getRegistration(event.id)
            const registered = isRegistered(event.id)

            return (
              <Card 
                key={event.id} 
                className="!p-0 !gap-0 bg-zinc-900 border-zinc-800 hover:border-zinc-700 sm:hover:-translate-y-1 hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300 cursor-pointer group grid-item overflow-hidden"
                style={{ animationDelay: `${index * 0.05}s` }}
                onClick={() => {
                  setSelectedEvent(event)
                  setIsEventDialogOpen(true)
                }}
              >
                {event.poster_url && (
                  <div className="relative h-40 sm:h-48 w-full overflow-hidden bg-black border-b border-zinc-800">
                    <Image
                      src={event.poster_url}
                      alt={`${event.title} poster`}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      unoptimized
                      onError={(e) => {
                        console.error('Image load error:', event.poster_url)
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  </div>
                )}
                <CardHeader className="px-4 sm:px-6 pt-4 sm:pt-6">
                  <div className="flex justify-between items-start gap-2">
                    <CardTitle className="text-base sm:text-lg lg:text-xl text-white">
                      {event.title}
                    </CardTitle>
                    {registered && (
                      <Badge 
                        variant={registration?.attended ? 'default' : 'secondary'}
                        className={`text-xs whitespace-nowrap ${registration?.attended ? 'bg-white text-black' : 'bg-zinc-800 text-white border-zinc-700'}`}
                      >
                        {registration?.attended ? 'Attended' : 'Registered'}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
                  <div className="space-y-2 sm:space-y-3">
                    <div className="flex items-center text-xs sm:text-sm text-gray-400">
                      <Calendar className="w-3 h-3 sm:w-4 sm:h-4 mr-2 text-gray-500 flex-shrink-0" />
                      <span className="truncate">{new Date(event.date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center text-xs sm:text-sm text-gray-400">
                      <Clock className="w-3 h-3 sm:w-4 sm:h-4 mr-2 text-gray-500 flex-shrink-0" />
                      <span className="truncate">{event.time}</span>
                    </div>
                    <div className="flex items-center text-xs sm:text-sm text-gray-400">
                      <MapPin className="w-3 h-3 sm:w-4 sm:h-4 mr-2 text-gray-500 flex-shrink-0" />
                      <span className="truncate">{event.location}</span>
                    </div>
                    <div className="flex items-center text-xs sm:text-sm text-gray-400">
                      <Users className="w-3 h-3 sm:w-4 sm:h-4 mr-2 text-gray-500 flex-shrink-0" />
                      <span className="truncate">Max {event.max_participants} participants</span>
                    </div>
                  </div>

                  <div className="mt-4 sm:mt-6">
                    {userProfile?.role === 'admin' ? (
                      <div className="text-center p-4 bg-zinc-800 border border-zinc-700 rounded-lg">
                        <p className="text-sm text-white font-medium">Admin View</p>
                        <p className="text-xs text-gray-500 mt-1">Admins manage events but cannot register as participants</p>
                      </div>
                    ) : registered ? (
                      <div className="space-y-2 sm:space-y-3">
                        <Button disabled className="w-full bg-zinc-800 text-gray-500 cursor-not-allowed border border-zinc-700 text-xs sm:text-sm">
                          {registration?.attended ? 'Attended' : 'Already Registered'}
                        </Button>
                        {registration && (
                          <div className="space-y-2 sm:space-y-3 animate-fade-in-up">
                            {!registration.attended && (
                              <div className="text-center">
                                <p className="text-xs sm:text-sm text-gray-600 mb-2">Your QR Code (click to download):</p>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    downloadQRCode(registration.qr_code, event.title)
                                  }}
                                  className="inline-block p-2 sm:p-3 bg-white rounded-lg hover:scale-105 transition-transform duration-300 cursor-pointer group"
                                >
                                  <Image 
                                    src={registration.qr_code} 
                                    alt="QR Code" 
                                    width={96}
                                    height={96}
                                    className="mx-auto w-20 h-20 sm:w-32 sm:h-32"
                                  />
                                  <div className="flex items-center justify-center gap-1 mt-1 text-gray-500 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Download className="w-3 h-3" />
                                    <span>Download</span>
                                  </div>
                                </button>
                              </div>
                            )}
                            {registration.attended && !hasFeedback(event.id) && (
                              <Button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  openFeedbackDialog(event.id, event.title)
                                }}
                                variant="outline"
                                size="sm"
                                className="w-full bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700 text-xs sm:text-sm"
                              >
                                <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                                Give Feedback
                              </Button>
                            )}
                            {registration.attended && hasFeedback(event.id) && (
                              <div className="text-center text-xs text-gray-500">
                                Feedback submitted
                              </div>
                            )}
                            {userProfile && registration.attended && (
                              <Button
                                onClick={async (e) => {
                                  e.stopPropagation()
                                  try {
                                    const authHeaders = await getAuthHeaders()
                                    const response = await fetch('/api/certificates/generate', {
                                      method: 'POST',
                                      headers: {
                                        'Content-Type': 'application/json',
                                        ...authHeaders,
                                      },
                                      body: JSON.stringify({ eventId: event.id, userId: user?.id }),
                                    })
                                    if (response.ok) {
                                      const blob = await response.blob()
                                      const url = window.URL.createObjectURL(blob)
                                      const a = document.createElement('a')
                                      a.href = url
                                      a.download = `certificate-${event.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.pdf`
                                      document.body.appendChild(a)
                                      a.click()
                                      window.URL.revokeObjectURL(url)
                                      document.body.removeChild(a)
                                    } else {
                                      alert('Failed to download certificate')
                                    }
                                  } catch (error) {
                                    console.error('Error downloading certificate:', error)
                                    alert('Failed to download certificate')
                                  }
                                }}
                                size="sm"
                                className="w-full text-xs sm:text-sm"
                              >
                                <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                                Download Certificate
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    ) : isEventPassed(event) ? (
                      <Button 
                        disabled 
                        className="w-full bg-zinc-800 text-gray-500 cursor-not-allowed border border-zinc-700 text-xs sm:text-sm"
                      >
                        Event Passed
                      </Button>
                    ) : (
                      <Button 
                        onClick={(e) => {
                          e.stopPropagation()
                          handleRegister(event.id)
                        }}
                        className="w-full bg-white text-black hover:bg-gray-200 font-medium transition-all duration-200 text-xs sm:text-sm"
                      >
                        Register for Event
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {events.length === 0 && (
          <div className="text-center py-16 animate-fade-in-up">
            <div className="inline-block p-8 bg-zinc-900 border border-zinc-800 rounded-lg hover:border-zinc-700 transition-all duration-300">
              <p className="text-gray-400 text-lg">No events available at the moment.</p>
              <p className="text-gray-600 text-sm mt-2">Check back soon for exciting events!</p>
            </div>
          </div>
        )}
      </div>

      {/* Event Details Dialog */}
      <Dialog open={isEventDialogOpen} onOpenChange={setIsEventDialogOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-black border-zinc-800 text-white animate-fade-in-scale">
          {selectedEvent && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl sm:text-2xl lg:text-3xl font-bold text-white pr-8">
                  {selectedEvent.title}
                </DialogTitle>
              </DialogHeader>
              
              {selectedEvent.poster_url && (
                <div className="relative h-48 sm:h-64 lg:h-72 w-full overflow-hidden rounded-lg border border-zinc-800">
                  <Image
                    src={selectedEvent.poster_url}
                    alt={`${selectedEvent.title} poster`}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              )}

              <div className="space-y-4 sm:space-y-6">
                <div className="bg-zinc-900 p-3 sm:p-4 rounded-lg border border-zinc-800">
                  <h3 className="font-semibold text-base sm:text-lg mb-2 sm:mb-3 text-white">Description</h3>
                  <p className="text-gray-400 whitespace-pre-wrap leading-relaxed text-xs sm:text-sm">{selectedEvent.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4 bg-zinc-900 rounded-lg border border-zinc-800">
                  <div className="flex items-center text-xs sm:text-sm text-gray-400">
                    <Calendar className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3 text-gray-500 flex-shrink-0" />
                    <span className="truncate">{new Date(selectedEvent.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center text-xs sm:text-sm text-gray-400">
                    <Clock className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3 text-gray-500 flex-shrink-0" />
                    <span className="truncate">{selectedEvent.time}</span>
                  </div>
                  <div className="flex items-center text-xs sm:text-sm text-gray-400">
                    <MapPin className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3 text-gray-500 flex-shrink-0" />
                    <span className="truncate">{selectedEvent.location}</span>
                  </div>
                  <div className="flex items-center text-xs sm:text-sm text-gray-400">
                    <Users className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3 text-gray-500 flex-shrink-0" />
                    <span className="truncate">Max {selectedEvent.max_participants} participants</span>
                  </div>
                </div>

                <div className="pt-3 sm:pt-4 border-t border-zinc-800">
                  {userProfile?.role === 'admin' ? (
                    <div className="text-center p-4 sm:p-6 bg-zinc-900 border border-zinc-800 rounded-lg">
                      <p className="text-xs sm:text-sm text-white font-medium">Admin View</p>
                      <p className="text-xs text-gray-500 mt-2">Admins manage events but cannot register as participants</p>
                    </div>
                  ) : isEventPassed(selectedEvent) ? (
                    <div className="text-center p-4 sm:p-6 bg-zinc-900 border border-zinc-800 rounded-lg">
                      <p className="text-xs sm:text-sm text-gray-400">This event has already passed</p>
                      <Button 
                        disabled 
                        className="w-full mt-3 sm:mt-4 bg-zinc-800 text-gray-500 cursor-not-allowed border border-zinc-700 text-xs sm:text-sm"
                      >
                        Event Passed
                      </Button>
                    </div>
                  ) : isRegistered(selectedEvent.id) ? (
                    <div className="space-y-3 sm:space-y-4">
                      {getRegistration(selectedEvent.id)?.attended ? (
                        <div className="space-y-3 sm:space-y-4">
                          <div className="text-center p-4 sm:p-6 bg-zinc-900 border border-zinc-800 rounded-lg">
                            <Badge className="mb-2 sm:mb-3 bg-white text-black text-xs">Attended</Badge>
                            <p className="text-xs sm:text-sm text-gray-400">You have attended this event</p>
                          </div>
                          {!hasFeedback(selectedEvent.id) && (
                            <Button
                              onClick={() => openFeedbackDialog(selectedEvent.id, selectedEvent.title)}
                              variant="outline"
                              className="w-full bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700"
                            >
                              <MessageSquare className="w-4 h-4 mr-2" />
                              Give Feedback
                            </Button>
                          )}
                          {hasFeedback(selectedEvent.id) && (
                            <div className="text-center text-sm text-gray-500 py-2">
                              Feedback submitted
                            </div>
                          )}
                          {getRegistration(selectedEvent.id) && (
                            <CertificateDownload
                              eventId={selectedEvent.id}
                              eventTitle={selectedEvent.title}
                              attended={true}
                              userId={user?.id}
                            />
                          )}
                        </div>
                      ) : (
                        <div className="text-center p-4 sm:p-6 bg-zinc-900 border border-zinc-800 rounded-lg">
                          <Badge className="mb-2 sm:mb-3 bg-zinc-800 text-white border-zinc-700 text-xs">Registered</Badge>
                          <p className="text-xs sm:text-sm text-gray-400 mb-3 sm:mb-4">You are registered for this event</p>
                          <div className="flex justify-center">
                            <button
                              onClick={() => {
                                const qr = getRegistration(selectedEvent.id)?.qr_code
                                if (qr) downloadQRCode(qr, selectedEvent.title)
                              }}
                              className="bg-white p-3 sm:p-4 rounded-lg border border-zinc-800 hover:scale-105 transition-transform cursor-pointer group"
                            >
                              <p className="text-xs text-gray-500 mb-2">Your QR Code (click to download):</p>
                              <Image 
                                src={getRegistration(selectedEvent.id)?.qr_code || ''} 
                                alt="Registration QR Code" 
                                width={150}
                                height={150}
                                className="mx-auto w-32 h-32 sm:w-40 sm:h-40"
                              />
                              <div className="flex items-center justify-center gap-1 mt-2 text-gray-500 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                                <Download className="w-3 h-3" />
                                <span>Download</span>
                              </div>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <Button 
                      className="w-full bg-white text-black hover:bg-gray-200 font-medium py-4 sm:py-6 text-sm sm:text-base lg:text-lg"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRegister(selectedEvent.id)
                      }}
                    >
                      Register for Event
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Feedback Dialog */}
      {feedbackEventId && (
        <FeedbackDialog
          isOpen={isFeedbackDialogOpen}
          onClose={() => {
            setIsFeedbackDialogOpen(false)
            setFeedbackEventId(null)
          }}
          eventId={feedbackEventId}
          eventTitle={feedbackEventTitle}
          userId={user?.id || ''}
          onSubmit={handleFeedbackSubmit}
        />
      )}
    </div>
  )
}