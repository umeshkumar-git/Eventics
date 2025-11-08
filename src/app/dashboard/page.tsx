'use client'

import { useState, useEffect } from 'react'
import { Navbar } from '@/components/layout/navbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { supabase } from '@/lib/supabase'
import { getCurrentUser } from '@/lib/auth'
import { generateQRCode, createRegistrationData } from '@/lib/qr-generator'
import { Calendar, MapPin, Users, Clock } from 'lucide-react'
import { CertificateDownload } from '@/components/certificate-download'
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

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-white mb-4"></div>
          <p className="text-gray-500 text-lg">Loading events...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950">
      <Navbar />
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 animate-fadeIn">
        <div className="mb-10 animate-slideDown">
          <h1 className="text-4xl font-bold gradient-text mb-2">
            Event Dashboard
          </h1>
          <p className="text-gray-400 text-lg">Discover and register for upcoming events</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event, index) => {
            const registration = getRegistration(event.id)
            const registered = isRegistered(event.id)

            return (
              <Card 
                key={event.id} 
                className="bg-zinc-900 border-zinc-800 hover:border-purple-500/30 transition-all duration-300 cursor-pointer group hover:-translate-y-1 hover:shadow-xl hover:shadow-purple-500/10 animate-slideUp"
                style={{ animationDelay: `${index * 50}ms` }}
                onClick={() => {
                  setSelectedEvent(event)
                  setIsEventDialogOpen(true)
                }}
              >
                {event.poster_url && (
                  <div className="relative h-48 w-full overflow-hidden bg-black">
                    <Image
                      src={event.poster_url}
                      alt={`${event.title} poster`}
                      fill
                      className="object-cover rounded-t-lg group-hover:scale-105 transition-transform duration-300"
                      unoptimized
                      onError={(e) => {
                        console.error('Image load error:', event.poster_url)
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  </div>
                )}
                <CardHeader>
                  <div className="flex justify-between items-start gap-2">
                    <CardTitle className="text-xl text-white break-all max-w-full overflow-hidden flex-1">
                      <span className="line-clamp-2 block" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                        {event.title}
                      </span>
                    </CardTitle>
                    {registered && (
                      <Badge 
                        variant={registration?.attended ? 'default' : 'secondary'}
                        className={registration?.attended ? 'bg-white text-black' : 'bg-zinc-800 text-white border-zinc-700'}
                      >
                        {registration?.attended ? 'Attended' : 'Registered'}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center text-sm text-gray-400">
                      <Calendar className="w-4 h-4 mr-2 text-gray-500" />
                      {new Date(event.date).toLocaleDateString()}
                    </div>
                    <div className="flex items-center text-sm text-gray-400">
                      <Clock className="w-4 h-4 mr-2 text-gray-500" />
                      {event.time}
                    </div>
                    <div className="flex items-start text-sm text-gray-400">
                      <MapPin className="w-4 h-4 mr-2 text-gray-500 flex-shrink-0 mt-0.5" />
                      <span className="break-words">{event.location}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-400">
                      <Users className="w-4 h-4 mr-2 text-gray-500" />
                      Max {event.max_participants} participants
                    </div>
                  </div>

                  <div className="mt-6">
                    {userProfile?.role === 'admin' ? (
                      <div className="text-center p-4 bg-zinc-800 border border-zinc-700 rounded-lg">
                        <p className="text-sm text-white font-medium">Admin View</p>
                        <p className="text-xs text-gray-500 mt-1">Admins manage events but cannot register as participants</p>
                      </div>
                    ) : registered ? (
                      <div className="space-y-3">
                        <Button disabled className="w-full bg-zinc-800 text-gray-500 cursor-not-allowed border border-zinc-700">
                          Already Registered
                        </Button>
                        {registration && (
                          <div className="space-y-3">
                            <div className="text-center">
                              <p className="text-sm text-gray-600 mb-2">Your QR Code:</p>
                              <Image 
                                src={registration.qr_code} 
                                alt="QR Code" 
                                width={128}
                                height={128}
                                className="mx-auto"
                              />
                            </div>
                            {userProfile && (
                              <CertificateDownload
                                registrationId={registration.id}
                                participantName={userProfile.full_name}
                                participantEmail={userProfile.email}
                                eventTitle={event.title}
                                eventDate={new Date(event.date).toLocaleDateString()}
                                attended={registration.attended}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <Button 
                        onClick={(e) => {
                          e.stopPropagation()
                          handleRegister(event.id)
                        }}
                        className="w-full bg-white text-black hover:bg-gray-200 font-medium"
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
          <div className="text-center py-16">
            <div className="inline-block p-8 bg-zinc-900 border border-zinc-800 rounded-lg">
              <p className="text-gray-400 text-lg">No events available at the moment.</p>
              <p className="text-gray-600 text-sm mt-2">Check back soon for exciting events!</p>
            </div>
          </div>
        )}
      </div>

      {/* Event Details Dialog */}
      <Dialog open={isEventDialogOpen} onOpenChange={setIsEventDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-black border-zinc-800 text-white">
          {selectedEvent && (
            <>
              <DialogHeader>
                <DialogTitle className="text-3xl font-bold text-white break-all max-w-full overflow-hidden">
                  <span className="block break-words" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                    {selectedEvent.title}
                  </span>
                </DialogTitle>
              </DialogHeader>
              
              {selectedEvent.poster_url && (
                <div className="relative h-72 w-full overflow-hidden rounded-lg border border-zinc-800">
                  <Image
                    src={selectedEvent.poster_url}
                    alt={`${selectedEvent.title} poster`}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              )}

              <div className="space-y-6">
                <div className="bg-zinc-900 p-4 rounded-lg border border-zinc-800">
                  <h3 className="font-semibold text-lg mb-3 text-white">Description</h3>
                  <p className="text-gray-400 whitespace-pre-wrap leading-relaxed break-words">{selectedEvent.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 p-4 bg-zinc-900 rounded-lg border border-zinc-800">
                  <div className="flex items-center text-sm text-gray-400">
                    <Calendar className="w-5 h-5 mr-3 text-gray-500" />
                    <span>{new Date(selectedEvent.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-400">
                    <Clock className="w-5 h-5 mr-3 text-gray-500" />
                    <span>{selectedEvent.time}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-400">
                    <MapPin className="w-5 h-5 mr-3 text-gray-500" />
                    <span>{selectedEvent.location}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-400">
                    <Users className="w-5 h-5 mr-3 text-gray-500" />
                    <span>Max {selectedEvent.max_participants} participants</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-800">
                  {userProfile?.role === 'admin' ? (
                    <div className="text-center p-6 bg-zinc-900 border border-zinc-800 rounded-lg">
                      <p className="text-sm text-white font-medium">Admin View</p>
                      <p className="text-xs text-gray-500 mt-2">Admins manage events but cannot register as participants</p>
                    </div>
                  ) : isRegistered(selectedEvent.id) ? (
                    <div className="space-y-4">
                      {getRegistration(selectedEvent.id)?.attended ? (
                        <div className="space-y-4">
                          <div className="text-center p-6 bg-zinc-900 border border-zinc-800 rounded-lg">
                            <Badge className="mb-3 bg-white text-black">Attended</Badge>
                            <p className="text-sm text-gray-400">You have attended this event</p>
                          </div>
                          {getRegistration(selectedEvent.id) && (
                            <CertificateDownload
                              registrationId={getRegistration(selectedEvent.id)!.id}
                              eventTitle={selectedEvent.title}
                              eventDate={selectedEvent.date}
                              participantName={userProfile?.full_name || ''}
                              participantEmail={userProfile?.email || ''}
                              attended={true}
                            />
                          )}
                        </div>
                      ) : (
                        <div className="text-center p-6 bg-zinc-900 border border-zinc-800 rounded-lg">
                          <Badge className="mb-3 bg-zinc-800 text-white border-zinc-700">Registered</Badge>
                          <p className="text-sm text-gray-400 mb-4">You are registered for this event</p>
                          <div className="flex justify-center">
                            <div className="bg-black p-4 rounded-lg border border-zinc-800">
                              <p className="text-xs text-gray-500 mb-2">Your QR Code:</p>
                              <div dangerouslySetInnerHTML={{ __html: getRegistration(selectedEvent.id)?.qr_code || '' }} />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <Button 
                      className="w-full bg-white text-black hover:bg-gray-200 font-medium py-6 text-lg"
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
    </div>
  )
}