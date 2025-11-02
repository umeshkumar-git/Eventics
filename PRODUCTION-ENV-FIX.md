# 🚨 Production vs Preview Environment Variables

## The Issue
- ✅ **Preview works** - Environment variables are set for preview deployments
- ❌ **Production fails** - Environment variables are NOT set for production deployments

## Why This Happens
Vercel has **separate environment variable settings** for different deployment types:
- **Development** (local)
- **Preview** (branch deployments, PRs)
- **Production** (main branch, custom domains)

## The Fix

### Step 1: Check Current Environment Variables
1. **Go to Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**
2. **Look at the "Environments" column** for each variable
3. You'll probably see they're only checked for "Preview" and "Development"

### Step 2: Enable Variables for Production
For **each environment variable**, you need to:

1. **Click the 3 dots** (⋯) next to the variable
2. **Click "Edit"**
3. **Check the "Production" checkbox** ✅
4. **Click "Save"**

**Do this for ALL variables:**
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `EMAIL_USER`
- `EMAIL_PASS`
- `NEXTAUTH_SECRET`
- `NEXT_PUBLIC_APP_URL`

### Step 3: Alternative - Add New Variables for Production
If editing doesn't work, **delete and re-add** each variable:

1. **Delete** the existing variable
2. **Add new** with same name and value
3. **Make sure "Production" is checked** when adding ✅

### Step 4: Redeploy Production
After updating all variables:
1. **Go to Deployments** tab
2. **Find your production deployment** (the one with the custom domain)
3. **Click "Redeploy"**
4. **Wait for completion**

### Step 5: Test Production
After redeployment:
- **Visit production URL**: `https://eventics-gflf2xjn0-vashus-projects-fc5046ce.vercel.app/api/debug-env`
- **Should show all variables as `true`**
- **Try login** - should work without errors

## Visual Guide
In Vercel environment variables, you should see:
```
Variable Name: NEXT_PUBLIC_SUPABASE_URL
Environments: ✅ Development ✅ Preview ✅ Production
```

## Common Mistake
Many people only check "Preview" and "Development" when adding variables, forgetting "Production".

**The fix is simple: Enable all environment variables for Production environment!** 🚀