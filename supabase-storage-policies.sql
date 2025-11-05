-- Supabase Storage Policies for Event Posters
-- Run these commands in your Supabase SQL Editor

-- First, make sure the bucket exists and is public
INSERT INTO storage.buckets (id, name, public) 
VALUES ('event-posters', 'event-posters', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Policy 1: Allow authenticated users to upload poster files
CREATE POLICY "Allow authenticated users to upload posters" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'event-posters' 
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = 'posters'
);

-- Policy 2: Allow public read access to poster files
CREATE POLICY "Allow public read access to posters" ON storage.objects
FOR SELECT USING (
  bucket_id = 'event-posters'
  AND (storage.foldername(name))[1] = 'posters'
);

-- Policy 3: Allow authenticated users to update their uploaded posters
CREATE POLICY "Allow authenticated users to update posters" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'event-posters' 
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = 'posters'
);

-- Policy 4: Allow authenticated users to delete posters
CREATE POLICY "Allow authenticated users to delete posters" ON storage.objects
FOR DELETE USING (
  bucket_id = 'event-posters' 
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = 'posters'
);

-- Alternative: If you want to restrict to admin users only, replace the above policies with:
/*
-- Admin-only upload policy
CREATE POLICY "Allow admin users to upload posters" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'event-posters' 
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = 'posters'
  AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Admin-only update policy  
CREATE POLICY "Allow admin users to update posters" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'event-posters' 
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = 'posters'
  AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

-- Admin-only delete policy
CREATE POLICY "Allow admin users to delete posters" ON storage.objects
FOR DELETE USING (
  bucket_id = 'event-posters' 
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = 'posters'
  AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);
*/