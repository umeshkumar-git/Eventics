import { NextRequest } from 'next/server'
import { requireAuth, requireAdmin } from './auth-server'

export async function authenticateRequest(request: NextRequest) {
  return requireAuth(request)
}

export async function requireAdminAuth(request: NextRequest) {
  return requireAdmin(request)
}
