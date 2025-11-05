-- SUPABASE STORAGE SETUP GUIDE
-- Since you can't run SQL directly, follow these steps in the Supabase Dashboard:

-- STEP 1: Create Storage Bucket
-- 1. Go to Supabase Dashboard > Storage
-- 2. Click "New bucket"
-- 3. Name: "event-posters"
-- 4. Check "Public bucket" (allows public read access)
-- 5. Click "Create bucket"

-- STEP 2: Set up Storage Policies
-- 1. Go to Storage > event-posters bucket
-- 2. Click "Policies" tab
-- 3. Click "New policy"
-- 4. Use the policy templates below:

-- POLICY 1: Allow INSERT (Upload)
-- Policy name: "Allow authenticated users to upload posters"
-- Operation: INSERT
-- Target roles: authenticated
-- USING expression: bucket_id = 'event-posters'
-- WITH CHECK expression: bucket_id = 'event-posters' AND (storage.foldername(name))[1] = 'posters'

-- POLICY 2: Allow SELECT (Read)  
-- Policy name: "Allow public read access to posters"
-- Operation: SELECT
-- Target roles: public, authenticated
-- USING expression: bucket_id = 'event-posters'

-- POLICY 3: Allow UPDATE
-- Policy name: "Allow authenticated users to update posters"
-- Operation: UPDATE
-- Target roles: authenticated  
-- USING expression: bucket_id = 'event-posters' AND (storage.foldername(name))[1] = 'posters'

-- POLICY 4: Allow DELETE
-- Policy name: "Allow authenticated users to delete posters"
-- Operation: DELETE
-- Target roles: authenticated
-- USING expression: bucket_id = 'event-posters' AND (storage.foldername(name))[1] = 'posters'

-- ALTERNATIVE: Admin-only policies (more restrictive)
-- For admin-only access, use this USING expression instead:
-- bucket_id = 'event-posters' AND EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')

-- QUICK TEST: Disable RLS temporarily (NOT RECOMMENDED for production)
-- If you want to test without policies, you can disable RLS:
-- Go to SQL Editor and run: ALTER TABLE storage.objects DISABLE ROW LEVEL SECURITY;