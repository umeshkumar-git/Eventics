const PLACEHOLDER_VALUES = new Set([
  '',
  'https://placeholder.supabase.co',
  'placeholder-key',
  'your_supabase_project_url',
  'your_supabase_anon_key',
  'your_supabase_service_role_key',
  'your_sendgrid_api_key',
  'your_cron_secret_token',
])

function isConfiguredValue(value: string | undefined): value is string {
  if (!value) return false
  const trimmed = value.trim()
  return trimmed.length > 0 && !PLACEHOLDER_VALUES.has(trimmed)
}

function assertServerContext(name: string): void {
  if (typeof window !== 'undefined') {
    throw new Error(`Security violation: ${name} cannot be accessed in browser code`)
  }
}

export function getPublicSupabaseConfig(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()

  if (!isConfiguredValue(url) || !isConfiguredValue(anonKey)) {
    throw new Error('Supabase client environment variables are not configured')
  }

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL is not a valid URL')
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL must use http or https')
  }

  return { url, anonKey }
}

export function isPublicSupabaseConfigured(): boolean {
  try {
    getPublicSupabaseConfig()
    return true
  } catch {
    return false
  }
}

export function getSupabaseServiceRoleKey(): string | null {
  assertServerContext('SUPABASE_SERVICE_ROLE_KEY')
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  return isConfiguredValue(key) ? key : null
}

export function getCronSecretToken(): string | null {
  assertServerContext('CRON_SECRET_TOKEN')
  const token = process.env.CRON_SECRET_TOKEN?.trim()
  return isConfiguredValue(token) ? token : null
}

export function getEmailServiceConfig(): {
  sendgridApiKey: string | null
  fromEmail: string
} {
  assertServerContext('SENDGRID_API_KEY')
  const apiKey = process.env.SENDGRID_API_KEY?.trim()
  const fromEmail = process.env.FROM_EMAIL?.trim() || 'noreply@eventics.vashu.in'
  return {
    sendgridApiKey: isConfiguredValue(apiKey) ? apiKey : null,
    fromEmail,
  }
}
