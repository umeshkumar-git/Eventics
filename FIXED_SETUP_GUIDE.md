# 🔧 Fixed Database Setup Guide

## The Issue
The original `database-schema-production.sql` used `DO $` blocks which aren't supported in Supabase SQL Editor.

## ✅ Solution: Use the Simple Schema

### Step 1: Use the Fixed Schema File
Use `database-schema-simple.sql` instead of `database-schema-production.sql`

### Step 2: Run in Supabase SQL Editor

1. **Open Supabase Dashboard** → SQL Editor
2. **Copy the entire contents** of `database-schema-simple.sql`
3. **Paste and run** the script
4. **Verify success** - you should see "Database setup complete with RLS enabled!"

### Step 3: Create Your First Admin User

After running the schema, create an admin user:

```sql
-- Replace with your actual email address
UPDATE profiles SET role = 'admin' 
WHERE email = 'your-email@example.com';
```

### Step 4: Test the Setup

```sql
-- Test queries to verify RLS is working
SELECT * FROM events; -- Should work for everyone
SELECT * FROM profiles WHERE role = 'admin'; -- Should show admin users
```

## 🚀 Quick Database Setup (2 minutes)

1. **Copy** `database-schema-simple.sql` content
2. **Paste** in Supabase SQL Editor  
3. **Run** the script
4. **Create admin**: `UPDATE profiles SET role = 'admin' WHERE email = 'your-email@example.com';`
5. **Done!** ✅

## What This Sets Up

✅ **Tables**: profiles, events, registrations  
✅ **Row Level Security**: Enabled with proper policies  
✅ **Admin Functions**: Role checking and validation  
✅ **Indexes**: Performance optimized  
✅ **Triggers**: Auto-update timestamps  
✅ **Permissions**: Properly configured  

## Verification Checklist

After running the script, verify:

- [ ] Tables created successfully
- [ ] RLS policies are active
- [ ] Admin functions work
- [ ] Indexes are created
- [ ] No error messages

## If You Still Get Errors

### Common Issues:

1. **Permission Error**: Make sure you're using the project owner account
2. **Syntax Error**: Copy the entire `database-schema-simple.sql` file exactly
3. **Table Exists**: The script drops existing tables first, so this shouldn't happen

### Alternative: Run Step by Step

If the full script fails, run these sections separately:

```sql
-- 1. Drop tables
DROP TABLE IF EXISTS registrations CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
```

```sql
-- 2. Create tables (copy from database-schema-simple.sql)
CREATE TABLE profiles (...);
CREATE TABLE events (...);
CREATE TABLE registrations (...);
```

```sql
-- 3. Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;
```

And so on...

## 🎉 Success!

Once the database is set up, you can:

- Sign up for an account
- Promote yourself to admin
- Create events
- Test all the new features

The database now has enterprise-level security with Row Level Security enabled!