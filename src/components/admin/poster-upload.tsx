'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Upload, Image as ImageIcon, Trash2 } from 'lucide-react'
import Image from 'next/image'

interface PosterUploadProps {
  eventId: string
  currentPosterUrl?: string | null
  onPosterUpdate: (posterUrl: string | null) => void
}

export function PosterUpload({ eventId, currentPosterUrl, onPosterUpdate }: PosterUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (file: File) => {
    if (!file) return

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      alert('Please upload a valid image file (JPEG, PNG, or WebP)')
      return
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5MB')
      return
    }

    uploadPoster(file)
  }

  const uploadPoster = async (file: File) => {
    setUploading(true)
    try {
      // Get the current session
      const { supabase } = await import('@/lib/supabase')
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        throw new Error('No active session. Please log in again.')
      }

      const formData = new FormData()
      formData.append('poster', file)

      const response = await fetch(`/api/events/${eventId}/poster`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        },
        body: formData
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Upload failed')
      }

      onPosterUpdate(result.poster_url)
      alert('Poster uploaded successfully!')
    } catch (error) {
      console.error('Upload error:', error)
      alert(error instanceof Error ? error.message : 'Failed to upload poster')
    } finally {
      setUploading(false)
    }
  }

  const deletePoster = async () => {
    if (!confirm('Are you sure you want to delete this poster?')) return

    setDeleting(true)
    try {
      // Get the current session
      const { supabase } = await import('@/lib/supabase')
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        throw new Error('No active session. Please log in again.')
      }

      const response = await fetch(`/api/events/${eventId}/poster`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Delete failed')
      }

      onPosterUpdate(null)
      alert('Poster deleted successfully!')
    } catch (error) {
      console.error('Delete error:', error)
      alert(error instanceof Error ? error.message : 'Failed to delete poster')
    } finally {
      setDeleting(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
  }

  return (
    <Card>
      <CardHeader className="px-4 sm:px-6 pt-4 sm:pt-6">
        <CardTitle className="flex items-center text-base sm:text-lg">
          <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
          Event Poster
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4 px-4 sm:px-6 pb-4 sm:pb-6">
        {currentPosterUrl ? (
          <div className="space-y-3 sm:space-y-4">
            <div className="relative">
              <Image
                src={currentPosterUrl}
                alt="Event poster"
                width={400}
                height={300}
                className="w-full h-40 sm:h-48 object-cover rounded-lg border"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:space-x-2">
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex-1 text-xs sm:text-sm"
              >
                <Upload className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                {uploading ? 'Uploading...' : 'Replace Poster'}
              </Button>
              <Button
                variant="destructive"
                onClick={deletePoster}
                disabled={deleting}
                className="flex-1 sm:flex-initial text-xs sm:text-sm"
              >
                <Trash2 className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                {deleting ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          </div>
        ) : (
          <div
            className={`border-2 border-dashed rounded-lg p-4 sm:p-8 text-center transition-colors ${
              dragOver
                ? 'border-blue-400 bg-blue-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <ImageIcon className="w-8 h-8 sm:w-12 sm:h-12 mx-auto text-gray-400 mb-3 sm:mb-4" />
            <p className="text-xs sm:text-sm text-gray-600 mb-3 sm:mb-4 px-2">
              Drag and drop an image here, or click to select
            </p>
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="text-xs sm:text-sm"
            >
              <Upload className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
              {uploading ? 'Uploading...' : 'Upload Poster'}
            </Button>
            <p className="text-[10px] sm:text-xs text-gray-500 mt-2">
              Supports JPEG, PNG, WebP • Max 5MB
            </p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFileSelect(file)
          }}
          className="hidden"
        />
      </CardContent>
    </Card>
  )
}