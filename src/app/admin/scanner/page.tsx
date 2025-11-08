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
    <div className="min-h-screen bg-black">
      <Navbar />
      <div className="max-w-7xl mx-auto py-4 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="mb-6 sm:mb-10 animate-fade-in-down">
          <Link href="/admin">
            <Button 
              variant="outline" 
              className="mb-4 sm:mb-6 bg-zinc-900 border-zinc-800 text-white hover:bg-zinc-800 hover:border-zinc-700 transition-all duration-200 text-xs sm:text-sm"
            >
              <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
              Back to Admin Dashboard
            </Button>
          </Link>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2">
            QR Code Scanner
          </h1>
          <p className="text-gray-500 text-sm sm:text-base lg:text-lg">Scan participant QR codes to mark attendance</p>
        </div>

        <div className="flex justify-center animate-fade-in-up animate-delay-200">
          <QRScanner />
        </div>
      </div>
    </div>
  )
}