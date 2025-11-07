# Troubleshooting Guide

## Issue: New Users Show Email Instead of Name

### Symptoms:
- New user signs up with their full name
- After login, the navbar shows their email instead of their name
- Events may not be visible

### Root Cause:
The database trigger that creates user profiles might not execute immediately or might fail in some cases.

### Solutions Implemented:

#### 1. Automatic Profile Creation Fallback
The signup API now includes a fallback mechanism:
- Waits 500ms for the database trigger to execute
- Checks if profile was created
- If not, creates the profile manually
- Location: `src/app/api/auth/signup/route.ts`

#### 2. Retry Logic in UI Components
Both Navbar and Dashboard now include retry logic:
- Attempts to load profile 3 times with 1-second delays
- Falls back to user metadata if profile still not found
- Ensures users can still use the app even if profile loading fails

#### 3. Database Fix Script
Run `fix-missing-profiles.sql` in Supabase SQL Editor to fix existing users:
```sql
-- This will create profiles for any users who don't have them
```

### How to Fix Existing Users:

1. **Via Supabase Dashboard:**
   - Go to SQL Editor
   - Run the `fix-missing-profiles.sql` script
   - This will create profiles for all users who don't have them

2. **Via Manual Profile Creation:**
   ```sql
   INSERT INTO public.profiles (id, email, full_name, role)
   VALUES (
     'user-uuid-here',
     'user@email.com',
     'User Full Name',
     'user'
   );
   ```

### Prevention:

The following mechanisms prevent this issue:
1. ✅ Database trigger creates profile on signup
2. ✅ API fallback creates profile if trigger fails
3. ✅ UI retry logic handles temporary failures
4. ✅ Metadata fallback ensures app still works

### Testing:

To test if the fix works:
1. Create a new user account
2. Check the navbar - should show full name, not email
3. Check dashboard - should show events
4. Verify in Supabase: `SELECT * FROM profiles WHERE email = 'test@email.com'`

## Issue: Events Not Showing for New Users

### Symptoms:
- New users can't see any events
- Old users can see events fine

### Possible Causes:

1. **Profile Not Created:**
   - If profile doesn't exist, some queries might fail
   - Solution: Run `fix-missing-profiles.sql`

2. **RLS Policy Issue:**
   - Check if RLS is enabled on events table
   - Verify "Anyone can view events" policy exists
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'events';
   ```

3. **Browser Cache:**
   - Clear browser cache and cookies
   - Try in incognito mode
   - Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)

4. **Session Issue:**
   - Sign out and sign back in
   - Check browser console for errors

### Quick Fixes:

1. **Clear All Data:**
   ```javascript
   // Run in browser console
   localStorage.clear();
   sessionStorage.clear();
   location.reload();
   ```

2. **Verify Database:**
   ```sql
   -- Check if events exist
   SELECT COUNT(*) FROM events;
   
   -- Check if user has profile
   SELECT * FROM profiles WHERE email = 'user@email.com';
   
   -- Check RLS policies
   SELECT * FROM pg_policies WHERE tablename = 'events';
   ```

3. **Check Browser Console:**
   - Open Developer Tools (F12)
   - Look for errors in Console tab
   - Check Network tab for failed requests

## General Debugging Steps:

1. **Check Supabase Logs:**
   - Go to Supabase Dashboard → Logs
   - Look for errors or warnings

2. **Check Server Logs:**
   - For Vercel: Check deployment logs
   - For local: Check terminal output

3. **Verify Environment Variables:**
   ```bash
   # Required variables
   NEXT_PUBLIC_SUPABASE_URL=your-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-key
   GMAIL_USER=your-email
   GMAIL_APP_PASSWORD=your-app-password
   ```

4. **Test Database Connection:**
   ```sql
   -- Run in Supabase SQL Editor
   SELECT current_user, current_database();
   ```

## Common Error Messages:

### "Profile not found"
- Run `fix-missing-profiles.sql`
- Check if user exists in auth.users
- Verify trigger is enabled

### "Unauthorized" or "401"
- Check if user is logged in
- Verify session is valid
- Clear cookies and re-login

### "RLS policy violation"
- Check RLS policies are correct
- Verify user has proper role
- Check if service role key is set

## Need More Help?

1. Check browser console for errors
2. Check Supabase logs
3. Verify all environment variables are set
4. Try creating a new test user
5. Check if database trigger is enabled:
   ```sql
   SELECT * FROM pg_trigger WHERE tgname = 'on_auth_user_created';
   ```
