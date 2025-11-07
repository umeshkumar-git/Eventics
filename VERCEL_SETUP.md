# Vercel Production Domain Setup

## Problem
You're being redirected to a preview URL like:
`https://eventics-gflf2xjn0-vashus-projects-fc5046ce.vercel.app/`

Instead of your production domain:
`https://eventics.vercel.app/`

## Solution

### Step 1: Set Production Domain in Vercel Dashboard

1. Go to your Vercel Dashboard: https://vercel.com/dashboard
2. Select your **Eventics** project
3. Go to **Settings** → **Domains**
4. You should see `eventics.vercel.app` listed
5. Make sure it's set as the **Production Domain** (it should have a "Production" badge)

### Step 2: Assign Production Branch

1. In Vercel Dashboard → **Settings** → **Git**
2. Set **Production Branch** to: `main` or `master` (whichever is your main branch)
3. This ensures deployments from this branch go to `eventics.vercel.app`

### Step 3: Redeploy to Production

Option A - Via Git:
```bash
git add .
git commit -m "Configure production deployment"
git push origin main
```

Option B - Via Vercel Dashboard:
1. Go to **Deployments** tab
2. Find your latest deployment
3. Click the three dots (•••)
4. Select **Promote to Production**

### Step 4: Verify Environment Variables

Make sure these are set in **Settings** → **Environment Variables** for **Production**:

```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key
GMAIL_USER=your-gmail
GMAIL_APP_PASSWORD=your-app-password
```

### Step 5: Update Supabase Redirect URLs

1. Go to Supabase Dashboard → Authentication → URL Configuration
2. Add these URLs:

**Site URL:**
```
https://eventics.vercel.app
```

**Redirect URLs:**
```
https://eventics.vercel.app/**
https://eventics.vercel.app/auth/callback
http://localhost:3000/**
```

### Understanding Vercel URLs

Vercel creates different URLs for different purposes:

1. **Production URL** (what you want):
   - `https://eventics.vercel.app`
   - Deployed from your production branch (main/master)
   - Stable and permanent

2. **Preview URLs** (what you're seeing):
   - `https://eventics-[hash]-[team].vercel.app`
   - Created for every push to non-production branches
   - Temporary and changes with each deployment

3. **Branch URLs**:
   - `https://eventics-git-[branch]-[team].vercel.app`
   - One per branch
   - Updates when branch is pushed

### Quick Fix

If you're still seeing preview URLs after following the steps above:

1. **Clear Browser Cache:**
   - Chrome/Edge: Ctrl+Shift+Delete (Cmd+Shift+Delete on Mac)
   - Select "Cached images and files"
   - Clear data

2. **Use Incognito/Private Mode:**
   - Test in a private browsing window
   - This ensures no cached redirects

3. **Check Current Deployment:**
   ```bash
   # In your project directory
   vercel --prod
   ```

4. **Force Production Deployment:**
   - Go to Vercel Dashboard
   - Deployments → Latest deployment
   - Click "Promote to Production"

### Troubleshooting

**Still seeing preview URL?**
- Check if you're on the correct branch (should be main/master)
- Verify production branch is set correctly in Vercel settings
- Make sure you're accessing `eventics.vercel.app` directly, not clicking old links

**Getting 404 errors?**
- Wait 1-2 minutes for DNS propagation
- Clear browser cache
- Try accessing in incognito mode

**Environment variables not working?**
- Make sure they're set for "Production" environment
- Redeploy after adding/changing variables
- Check for typos in variable names

### Custom Domain (Optional)

If you want to use a custom domain like `eventics.com`:

1. Go to Vercel Dashboard → Settings → Domains
2. Click "Add Domain"
3. Enter your domain name
4. Follow the DNS configuration instructions
5. Wait for DNS propagation (can take up to 48 hours)

### Verification

After setup, verify everything works:

1. Visit `https://eventics.vercel.app` directly
2. Sign up for a new account
3. Check that you receive email notifications
4. Verify events are visible
5. Test registration and QR code generation

### Need Help?

If you're still having issues:

1. Check Vercel deployment logs for errors
2. Verify all environment variables are set
3. Make sure Supabase URLs are updated
4. Try redeploying from scratch
5. Contact Vercel support if needed

## Current Configuration

Your project is configured to use:
- Production URL: `https://eventics.vercel.app`
- Email links point to: `https://eventics.vercel.app/dashboard`
- Framework: Next.js 15.1.0
- Region: Washington, D.C. (iad1)
