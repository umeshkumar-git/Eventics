'use client'

import { Navbar } from '@/components/layout/navbar'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import dynamic from 'next/dynamic'

const QRScanner = dynamic(() => import('@/components/qr-scanner').then(mod => ({ default: mod.QRScanner })), {
  ssr: false,
  loading: () => <div className="flex justify-center items-center h-64">Loading scanner...</div>
})

export default function ScannerPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <Link href="/admin">
            <Button variant="outline" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Admin Dashboard
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">QR Code Scanner</h1>
          <p className="mt-2 text-gray-600">Scan participant QR codes to mark attendance</p>
        </div>

        <div className="flex justify-center">
          <QRScanner />
        </div>
      </div>
    </div>
  )
}