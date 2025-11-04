import { NextResponse } from 'next/server'

export async function GET() {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    deployment: {
      vercel: !!process.env.VERCEL,
      vercelUrl: process.env.VERCEL_URL,
      vercelEnv: process.env.VERCEL_ENV
    },
    apiRoutes: {
      scanQr: '/api/scan-qr',
      testQr: '/api/test-qr',
      health: '/api/health'
    }
  }
  
  return NextResponse.json(health)
}