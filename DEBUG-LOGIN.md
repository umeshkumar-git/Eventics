# 🐛 Debug "Failed to fetch" Login Error

## The Problem
"Failed to fetch" during login usually means:
1. Environment variables not set correctly in Vercel
2. Supabase URL/keys mismatch
3. CORS issues with domain configuration

## Step-by-Step Fix

### 1. Update Vercel Environment Variables
Go to Vercel Dashboard → Your Project → Settings → Environment Variables

**Update this variable:**
- `NEXT_PUBLIC_APP_URL` = `https://eventics-gflf2xjn0-vashus-projects-fc5046ce.vercel.app`

**Verify these are set correctly:**
- `NEXT_PUBLIC_SUPABASE_URL` = `https://kdnesxpdbhctoicdfflh.supabase.co`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

### 2. Update Supabase Authentication Settings
1. Go to Supabase Dashboard → Authentication → Settings
2. **Site URL**: `https://eventics-gflf2xjn0-vashus-projects-fc5046ce.vercel.app`
3. **Redirect URLs**: Add these:
   - `https://eventics-gflf2xjn0-vashus-projects-fc5046ce.vercel.app/**`
   - `https://eventics-gflf2xjn0-vashus-projects-fc5046ce.vercel.app/auth/callback`

### 3. Check Browser Console
1. Open your deployed app
2. Press F12 → Console tab
3. Try to login and look for error messages
4. Common errors:
   - CORS errors
   - 404 errors (wrong API endpoints)
   - Authentication errors

### 4. Test Database Connection
In Supabase Dashboard → SQL Editor, run:
```sql
SELECT * FROM profiles LIMIT 1;
```
This should work without errors.

### 5. Redeploy After Changes
After updating environment variables in Vercel:
1. Go to Deployments tab
2. Click "Redeploy" on latest deployment
3. Wait for deployment to complete

## Quick Test
Try these URLs in your browser:
- ✅ Main app: https://eventics-gflf2xjn0-vashus-projects-fc5046ce.vercel.app
- ✅ API health: https://eventics-gflf2xjn0-vashus-projects-fc5046ce.vercel.app/api/events

## If Still Not Working
1. Check Vercel Function logs for API errors
2. Verify Supabase project is active
3. Test with a fresh incognito browser window
4. Check if RLS policies are blocking requests

## Common Solutions
- **CORS Error**: Update Supabase Site URL
- **404 Error**: Check API route paths
- **Auth Error**: Verify Supabase keys in Vercel
- **Network Error**: Check environment variables

**Most likely fix: Update NEXT_PUBLIC_APP_URL in Vercel and redeploy!**