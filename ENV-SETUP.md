# 🔑 Environment Variables Setup for Vercel

## The Current Error
```
Error: supabaseUrl is required.
```

This happens because Vercel doesn't have the required environment variables during build time.

## Required Environment Variables

### 1. Get Supabase Credentials
1. Go to your Supabase project dashboard
2. Click **Settings** → **API**
3. Copy these values:
   - **Project URL** → use for `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → use for `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role secret** key → use for `SUPABASE_SERVICE_ROLE_KEY`

### 2. Add to Vercel
1. Go to your Vercel project dashboard
2. Click **Settings** → **Environment Variables**
3. Add each variable:

| Variable Name | Value | Example |
|---------------|-------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | `https://abc123.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role key | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `EMAIL_USER` | Your Gmail address | `your-email@gmail.com` |
| `EMAIL_PASS` | Your Gmail app password | `abcd efgh ijkl mnop` |
| `NEXTAUTH_SECRET` | Any random string | `your-random-secret-here` |
| `NEXT_PUBLIC_APP_URL` | Your Vercel domain | `https://your-app.vercel.app` |

### 3. Redeploy
After adding all environment variables:
1. Go to **Deployments** tab in Vercel
2. Click **Redeploy** on the latest deployment
3. The build should now succeed! ✅

## Important Notes
- **NEXT_PUBLIC_** variables are exposed to the browser
- **Without NEXT_PUBLIC_** variables are server-side only
- All variables are required for the app to function properly
- The build will fail if Supabase variables are missing

## Verification
After successful deployment, test:
1. User signup/login
2. Database connections
3. Email functionality (if configured)

**Add these environment variables and redeploy to fix the build error!** 🚀