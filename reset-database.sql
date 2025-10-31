-- Reset Database Script
-- Use this if you need to completely reset your database during development
-- WARNING: This will delete all data!

-- Drop triggers first (before dropping tables they reference)
DO $$ 
BEGIN
    -- Drop trigger on auth.users (this should always exist)
    DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
    
    -- Drop trigger on events table only if it exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'events') THEN
        DROP TRIGGER IF EXISTS on_events_updated ON events;
    END IF;
END $$;

-- Drop functions
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.handle_updated_at() CASCADE;

-- Drop tables in correct order (child tables first)
DROP TABLE IF EXISTS registrations CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Verify cleanup
SELECT 'Tables remaining:' as status, table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('profiles', 'events', 'registrations');

SELECT 'Functions remaining:' as status, proname as function_name
FROM pg_proc 
WHERE proname IN ('handle_new_user', 'handle_updated_at');

-- Now run either supabase-schema-simple.sql or supabase-schema-fixed.sql to recreate everything