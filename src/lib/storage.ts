import { supabase } from './supabase'

export class StorageService {
  private static BUCKET_NAME = 'event-posters'

  /**
   * Upload a poster image to Supabase storage
   */
  static async uploadPoster(file: File, eventId: string): Promise<{ url: string; path: string }> {
    try {
      // Generate unique filename
      const fileExt = file.name.split('.').pop()
      const fileName = `${eventId}-${Date.now()}.${fileExt}`
      const filePath = `posters/${fileName}`

      // Upload file to storage
      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (error) {
        throw new Error(`Upload failed: ${error.message}`)
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(filePath)

      return {
        url: urlData.publicUrl,
        path: filePath
      }
    } catch (error) {
      console.error('Error uploading poster:', error)
      throw error
    }
  }

  /**
   * Delete a poster from storage
   */
  static async deletePoster(filePath: string): Promise<void> {
    try {
      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove([filePath])

      if (error) {
        throw new Error(`Delete failed: ${error.message}`)
      }
    } catch (error) {
      console.error('Error deleting poster:', error)
      throw error
    }
  }

  /**
   * Update poster - delete old and upload new
   */
  static async updatePoster(file: File, eventId: string, oldPath?: string): Promise<{ url: string; path: string }> {
    try {
      // Delete old poster if exists
      if (oldPath) {
        await this.deletePoster(oldPath)
      }

      // Upload new poster
      return await this.uploadPoster(file, eventId)
    } catch (error) {
      console.error('Error updating poster:', error)
      throw error
    }
  }

  /**
   * Validate image file
   */
  static validateImageFile(file: File): { valid: boolean; error?: string } {
    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: 'Please upload a valid image file (JPEG, PNG, or WebP)'
      }
    }

    // Check file size (max 5MB)
    const maxSize = 5 * 1024 * 1024 // 5MB in bytes
    if (file.size > maxSize) {
      return {
        valid: false,
        error: 'Image size must be less than 5MB'
      }
    }

    return { valid: true }
  }
}