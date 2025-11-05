-- Setup Supabase Storage for Event Posters
-- Run this script in Supabase SQL Editor after creating the bucket in Storage UI

-- First, create the bucket in Supabase Dashboard > Storage
-- Bucket name: event-posters
-- Public: true (for public access to poster images)

-- Create RLS policies for the storage bucket
-- Note: These policies should be created in the Supabase Dashboard > Storage > Policies

-- Policy 1: Allow authenticated users to view posters
-- Name: "Allow public read access to posters"
-- Allowed operation: SELECT
-- Target roles: public
-- Policy definition: true

-- Policy 2: Allow admins to upload posters  
-- Name: "Allow admins to upload posters"
-- Allowed operation: INSERT
-- Target roles: authenticated
-- Policy definition: 
-- EXISTS (
--   SELECT 1 FROM profiles 
--   WHERE profiles.id = auth.uid() 
--   AND profiles.role = 'admin'
-- )

-- Policy 3: Allow admins to update posters
-- Name: "Allow admins to update posters"  
-- Allowed operation: UPDATE
-- Target roles: authenticated
-- Policy definition:
-- EXISTS (
--   SELECT 1 FROM profiles 
--   WHERE profiles.id = auth.uid() 
--   AND profiles.role = 'admin'
-- )

-- Policy 4: Allow admins to delete posters
-- Name: "Allow admins to delete posters"
-- Allowed operation: DELETE  
-- Target roles: authenticated
-- Policy definition:
-- EXISTS (
--   SELECT 1 FROM profiles 
--   WHERE profiles.id = auth.uid() 
--   AND profiles.role = 'admin'
-- )

-- Success message
SELECT 'Storage bucket policies setup instructions provided!' as message;
SELECT 'Please create the "event-posters" bucket in Supabase Dashboard > Storage' as instruction1;
SELECT 'Then create the RLS policies as described in the comments above' as instruction2;