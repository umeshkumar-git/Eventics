# 🚨 "Server configuration error" Debug Guide

## The Error
Getting "Server configuration error" during signin means environment variables are missing in Vercel.

## Step 1: Test the API Directly
Visit this URL in your browser:
```
https://eventics-gflf2xjn0-vashus-projects-fc5046ce.vercel.app/api/test-supabase
```

**Expected responses:**
- ✅ Success: `{"success":true,"message":"Supabase connection working"}`
- ❌ Error: `{"error":"Missing environment variables"}`

## Step 2: Check Vercel Environment Variables
1. **Go to Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**
2. **Verify these exist:**
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

## Step 3: Add Missing Variables
If any are missing, add them:

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://kdnesxpdbhctoicdfflh.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtkbmVzeHBkYmhjdG9pY2RmZmxoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE4NjE2NzUsImV4cCI6MjA3NzQzNzY3NX0.zJr2roHl2WNIL4BpAA5E3QLedtwrTdBUt0oY8FBW8pg` |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtkbmVzeHBkYmhjdG9pY2RmZmxoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTg2MTY3NSwiZXhwIjoyMDc3NDM3Njc1fQ.ZfSkgzSjcS0OcBGLUc1-mLZBtbl_HGdGDjU0A6ALO6Q` |

## Step 4: Redeploy After Adding Variables
1. **Save** all environment variables
2. Go to **Deployments** tab
3. Click **"Redeploy"** on latest deployment
4. **Wait** for deployment to complete

## Step 5: Test Again
After redeployment:
1. **Test API**: Visit `/api/test-supabase` again
2. **Try login**: Should work without "Server configuration error"

## Common Issues
- **Variables not saved**: Make sure to click "Save" for each variable
- **Deployment not triggered**: Manually redeploy after adding variables
- **Wrong values**: Double-check the URLs and keys match your Supabase project

## Quick Fix Commands
If you have Vercel CLI installed:
```bash
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
```

**The most likely issue is missing environment variables in Vercel!**