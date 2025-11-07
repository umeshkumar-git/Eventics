s# Event Poster Management Setup Guide

This guide will help you set up the event poster management functionality in your Eventics application.

## Database Setup

### 1. Add Poster Fields to Events Table

Run the following SQL in your Supabase SQL Editor:

```sql
-- Add poster fields to events table
ALTER TABLE events 
ADD COLUMN poster_url TEXT,
ADD COLUMN poster_path TEXT;

-- Add index for poster fields
CREATE INDEX idx_events_poster_url ON events(poster_url) WHERE poster_url IS NOT NULL;
```

### 2. Create Storage Bucket

1. Go to Supabase Dashboard > Storage
2. Create a new bucket named `event-posters`
3. Set the bucket to **Public** (for public access to poster images)

### 3. Set Up Storage Policies

In Supabase Dashboard > Storage > Policies, create the following policies for the `event-posters` bucket:

#### Policy 1: Allow public read access to posters
- **Name**: "Allow public read access to posters"
- **Allowed operation**: SELECT
- **Target roles**: public
- **Policy definition**: `true`

#### Policy 2: Allow admins to upload posters
- **Name**: "Allow admins to upload posters"
- **Allowed operation**: INSERT
- **Target roles**: authenticated
- **Policy definition**:
```sql
EXISTS (
  SELECT 1 FROM profiles 
  WHERE profiles.id = auth.uid() 
  AND profiles.role = 'admin'
)
```

#### Policy 3: Allow admins to update posters
- **Name**: "Allow admins to update posters"
- **Allowed operation**: UPDATE
- **Target roles**: authenticated
- **Policy definition**:
```sql
EXISTS (
  SELECT 1 FROM profiles 
  WHERE profiles.id = auth.uid() 
  AND profiles.role = 'admin'
)
```

#### Policy 4: Allow admins to delete posters
- **Name**: "Allow admins to delete posters"
- **Allowed operation**: DELETE
- **Target roles**: authenticated
- **Policy definition**:
```sql
EXISTS (
  SELECT 1 FROM profiles 
  WHERE profiles.id = auth.uid() 
  AND profiles.role = 'admin'
)
```

## Features Included

### Admin Panel Features
- **Poster Upload**: Drag & drop or click to upload event posters
- **Poster Preview**: View current poster with full-size preview
- **Poster Replacement**: Replace existing posters with new ones
- **Poster Deletion**: Remove posters from events
- **File Validation**: Automatic validation for file type and size

### User Dashboard Features
- **Poster Display**: Event posters are displayed prominently on event cards
- **Responsive Design**: Posters adapt to different screen sizes
- **Fallback Handling**: Events without posters display normally

### Technical Features
- **Supabase Storage Integration**: Secure file storage with RLS policies
- **Automatic Cleanup**: Old posters are deleted when replaced
- **File Type Validation**: Supports JPEG, PNG, and WebP formats
- **Size Limits**: Maximum 5MB file size
- **Unique Naming**: Prevents filename conflicts with timestamp-based naming

## File Structure

The poster management functionality includes:

```
src/
├── components/admin/
│   ├── poster-upload.tsx          # Poster upload component
│   └── bulk-notification.tsx      # Bulk notification panel
├── app/api/
│   ├── events/[id]/poster/
│   │   └── route.ts              # Poster upload/delete API
│   └── admin/bulk-notification/
│       └── route.ts              # Bulk notification API
├── lib/
│   └── storage.ts                # Storage service utilities
└── app/
    ├── admin/page.tsx            # Updated admin dashboard
    └── dashboard/page.tsx        # Updated user dashboard
```

## Usage Instructions

### For Admins

1. **Access Admin Panel**: Navigate to `/admin`
2. **Manage Posters**: Click the image icon (📷) next to any event
3. **Upload Poster**: 
   - Drag and drop an image file, or
   - Click "Upload Poster" to select a file
4. **Replace Poster**: Click "Replace Poster" to upload a new image
5. **Delete Poster**: Click "Delete" to remove the current poster

### Supported File Formats
- JPEG (.jpg, .jpeg)
- PNG (.png)
- WebP (.webp)
- Maximum file size: 5MB

### File Naming Convention
Uploaded files are automatically renamed using the pattern:
`{eventId}-{timestamp}.{extension}`

This ensures unique filenames and prevents conflicts.

## Troubleshooting

### Common Issues

1. **Upload Fails**: Check that the storage bucket exists and is public
2. **Permission Denied**: Verify RLS policies are correctly configured
3. **File Too Large**: Ensure files are under 5MB
4. **Invalid File Type**: Only JPEG, PNG, and WebP are supported

### Verification Steps

1. Check that the `event-posters` bucket exists in Supabase Storage
2. Verify the bucket is set to public
3. Confirm all RLS policies are created and active
4. Test upload with a small image file (< 1MB)

## Security Considerations

- Only admin users can upload, update, or delete posters
- File type validation prevents malicious uploads
- File size limits prevent storage abuse
- RLS policies ensure proper access control
- Old files are automatically cleaned up when replaced

## Performance Notes

- Images are served directly from Supabase CDN
- Posters are optimized for web display
- Lazy loading is implemented for better performance
- Responsive images adapt to screen sizes