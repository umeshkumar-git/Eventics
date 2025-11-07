'use client'

import { useState, useEffect } from 'react'
import { Navbar } from '@/components/layout/navbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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

        // Load user profile
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentUser.id)
          .single()

        if (profileError) throw profileError
        setUserProfile(profileData)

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
      <div className="min-h-screen flex items-center justify-center">
        <div>Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Event Dashboard</h1>
          <p className="mt-2 text-gray-600">Discover and register for upcoming events</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const registration = getRegistration(event.id)
            const registered = isRegistered(event.id)

            return (
              <Card key={event.id} className="hover:shadow-lg transition-shadow">
                {event.poster_url ? (
                  <div className="relative h-48 w-full overflow-hidden bg-gray-100">
                    <Image
                      src={event.poster_url}
                      alt={`${event.title} poster`}
                      fill
                      className="object-cover rounded-t-lg"
                      unoptimized
                      onError={(e) => {
                        console.error('Image load error:', event.poster_url)
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                    {/* Debug: Show poster URL */}
                    <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs p-1 truncate">
                      {event.poster_url}
                    </div>
                  </div>
                ) : (
                  <div className="h-48 w-full bg-gray-200 flex items-center justify-center text-gray-400">
                    No poster
                  </div>
                )}
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-xl">{event.title}</CardTitle>
                    {registered && (
                      <Badge variant={registration?.attended ? 'default' : 'secondary'}>
                        {registration?.attended ? 'Attended' : 'Registered'}
                      </Badge>
                    )}
                  </div>
                  <CardDescription>{event.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="w-4 h-4 mr-2" />
                      {new Date(event.date).toLocaleDateString()}
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Clock className="w-4 h-4 mr-2" />
                      {event.time}
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <MapPin className="w-4 h-4 mr-2" />
                      {event.location}
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Users className="w-4 h-4 mr-2" />
                      Max {event.max_participants} participants
                    </div>
                  </div>

                  <div className="mt-6">
                    {userProfile?.role === 'admin' ? (
                      <div className="text-center p-4 bg-blue-50 rounded-lg">
                        <p className="text-sm text-blue-600 font-medium">Admin View</p>
                        <p className="text-xs text-blue-500 mt-1">Admins manage events but cannot register as participants</p>
                      </div>
                    ) : registered ? (
                      <div className="space-y-3">
                        <Button disabled className="w-full">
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
                        onClick={() => handleRegister(event.id)}
                        className="w-full"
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
          <div className="text-center py-12">
            <p className="text-gray-500">No events available at the moment.</p>
          </div>
        )}
      </div>
    </div>
  )
}