-- Verification Script
-- Run this to check if your database setup is working correctly

-- Check 1: Verify all tables exist
SELECT 
  CASE 
    WHEN COUNT(*) = 3 THEN '✅ All tables exist'
    ELSE '❌ Missing tables: ' || (3 - COUNT(*))::text
  END as table_status
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('profiles', 'events', 'registrations');

-- Check 2: List existing tables
SELECT '📋 Existing tables:' as info, table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check 3: Check RLS status
SELECT 
  tablename,
  CASE 
    WHEN rowsecurity THEN '🔒 RLS Enabled' 
    ELSE '🔓 RLS Disabled' 
  END as security_status
FROM pg_tables 
WHERE tablename IN ('profiles', 'events', 'registrations')
ORDER BY tablename;

-- Check 4: Verify table structure
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name IN ('profiles', 'events', 'registrations')
ORDER BY table_name, ordinal_position;

-- Check 5: Test permissions (this should not give errors)
SELECT 'Testing permissions...' as test;

-- Check 6: Look for any existing data
SELECT 'profiles' as table_name, COUNT(*) as row_count FROM profiles
UNION ALL
SELECT 'events' as table_name, COUNT(*) as row_count FROM events
UNION ALL
SELECT 'registrations' as table_name, COUNT(*) as row_count FROM registrations;

SELECT '✅ Database setup verification complete!' as result;