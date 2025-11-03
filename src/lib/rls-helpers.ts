import { supabase } from './supabase'

/**
 * Helper functions for Row Level Security operations
 */

export async function checkAdminRole(userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single()

    if (error) {
      console.error('Error checking admin role:', error)
      return false
    }

    return data?.role === 'admin'
  } catch (error) {
    console.error('Error in checkAdminRole:', error)
    return false
  }
}

export async function getCurrentUserProfile() {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      throw new Error('No authenticated user')
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (error) {
      throw new Error(`Failed to get user profile: ${error.message}`)
    }

    return { user, profile }
  } catch (error) {
    console.error('Error getting current user profile:', error)
    throw error
  }
}

export async function ensureUserProfile(userId: string, email: string, fullName: string) {
  try {
    // Check if profile exists
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .single()

    if (existingProfile) {
      return existingProfile
    }

    // Create profile if it doesn't exist
    const { data: newProfile, error } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        email,
        full_name: fullName,
        role: 'user'
      })
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to create user profile: ${error.message}`)
    }

    return newProfile
  } catch (error) {
    console.error('Error ensuring user profile:', error)
    throw error
  }
}

export async function promoteToAdmin(userId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', userId)

    if (error) {
      console.error('Error promoting user to admin:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in promoteToAdmin:', error)
    return false
  }
}

export async function getUserRegistrations(userId: string) {
  try {
    const { data, error } = await supabase
      .from('registrations')
      .select(`
        *,
        events (
          id,
          title,
          description,
          date,
          time,
          location
        )
      `)
      .eq('user_id', userId)
      .order('registered_at', { ascending: false })

    if (error) {
      throw new Error(`Failed to get user registrations: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error('Error getting user registrations:', error)
    throw error
  }
}

export async function getEventRegistrations(eventId: string, adminUserId?: string) {
  try {
    // If adminUserId is provided, verify admin role
    if (adminUserId) {
      const isAdmin = await checkAdminRole(adminUserId)
      if (!isAdmin) {
        throw new Error('Unauthorized: Admin role required')
      }
    }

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
      .order('registered_at', { ascending: false })

    if (error) {
      throw new Error(`Failed to get event registrations: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error('Error getting event registrations:', error)
    throw error
  }
}

export async function validateEventAccess(eventId: string, userId: string, action: 'read' | 'write' | 'delete') {
  try {
    const { data: event, error } = await supabase
      .from('events')
      .select('created_by')
      .eq('id', eventId)
      .single()

    if (error) {
      throw new Error(`Event not found: ${error.message}`)
    }

    // Read access is allowed for everyone
    if (action === 'read') {
      return true
    }

    // Write/Delete access requires admin role
    const isAdmin = await checkAdminRole(userId)
    if (!isAdmin) {
      throw new Error('Unauthorized: Admin role required for this action')
    }

    return true
  } catch (error) {
    console.error('Error validating event access:', error)
    throw error
  }
}

export async function validateRegistrationAccess(registrationId: string, userId: string, action: 'read' | 'write') {
  try {
    const { data: registration, error } = await supabase
      .from('registrations')
      .select('user_id')
      .eq('id', registrationId)
      .single()

    if (error) {
      throw new Error(`Registration not found: ${error.message}`)
    }

    // Users can access their own registrations
    if (registration.user_id === userId) {
      return true
    }

    // Admins can access all registrations
    const isAdmin = await checkAdminRole(userId)
    if (isAdmin) {
      return true
    }

    throw new Error('Unauthorized: You can only access your own registrations')
  } catch (error) {
    console.error('Error validating registration access:', error)
    throw error
  }
}