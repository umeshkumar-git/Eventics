# 🚨 Quick Vercel Setup Fix

## The Problem
Vercel error: "No Next.js version detected" - This happens because Vercel is looking in the wrong directory.

## The Solution

### Step 1: Correct Root Directory
When importing your project to Vercel:

1. **Import your GitHub repository**
2. **BEFORE clicking Deploy**, click "Configure Project"
3. **Set Root Directory to: `eventics`** (not the repo root)
4. **Framework Preset**: Should auto-detect as "Next.js"
5. **Now click Deploy**

### Step 2: If Already Deployed
If you already have a Vercel project:

1. Go to your project in Vercel dashboard
2. Click **Settings**
3. Scroll to **Root Directory**
4. Change it to: `eventics`
5. **Save** and redeploy

### Step 3: Verify Structure
Your repository structure should be:
```
your-repo/
├── eventics/          ← This should be the Root Directory
│   ├── package.json   ← Vercel needs to find this
│   ├── next.config.ts
│   ├── src/
│   └── ...
└── other-files/
```

## Environment Variables
Don't forget to add these in Vercel → Settings → Environment Variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `EMAIL_USER`
- `EMAIL_PASS`
- `NEXTAUTH_SECRET`
- `NEXT_PUBLIC_APP_URL` (your Vercel domain)

## Test Deployment
After fixing the root directory, your build should succeed! 🎉