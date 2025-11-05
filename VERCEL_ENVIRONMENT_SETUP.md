# 🚀 Vercel Environment Variables Setup Guide

## 🎯 Issue: Missing Environment Variables on Vercel

If you're getting "Invalid registration" errors or database connection issues, it's likely because the Supabase environment variables aren't configured in your Vercel deployment.

## 📋 Required Environment Variables

Your application needs these environment variables to connect to Supabase:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

## 🔧 How to Set Environment Variables in Vercel

### **Method 1: Vercel Dashboard (Recommended)**

1. **Go to your Vercel Dashboard**
   - Visit: https://vercel.com/dashboard
   - Select your project (Eventics)

2. **Navigate to Settings**
   - Click on your project
   - Go to "Settings" tab
   - Click "Environment Variables" in the sidebar

3. **Add Environment Variables**
   - Click "Add New" button
   - Add each variable:

   **Variable 1:**
   - Name: `NEXT_PUBLIC_SUPABASE_URL`
   - Value: `https://your-project-id.supabase.co`
   - Environment: Production, Preview, Development (select all)

   **Variable 2:**
   - Name: `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Value: `your-anon-key-from-supabase`
   - Environment: Production, Preview, Development (select all)

4. **Redeploy**
   - Go to "Deployments" tab
   - Click "..." on latest deployment
   - Click "Redeploy"

### **Method 2: Vercel CLI**

If you have Vercel CLI installed:

```bash
# Set production environment variables
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production

# Redeploy
vercel --prod
```

## 🔍 How to Find Your Supabase Credentials

1. **Go to Supabase Dashboard**
   - Visit: https://supabase.com/dashboard
   - Select your project

2. **Get Project URL**
   - Go to "Settings" → "API"
   - Copy "Project URL"
   - Example: `https://abcdefghijklmnop.supabase.co`

3. **Get Anon Key**
   - In the same "API" section
   - Copy "anon public" key
   - Example: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`

## ✅ Verify Configuration

After setting environment variables:

1. **Use Health Check**
   - Visit: `https://your-app.vercel.app/api/health`
   - Should show: `"supabaseConfigured": true`

2. **Use QR Scanner Diagnostics**
   - Go to QR Scanner page
   - Click "Test API" button
   - Should show environment info in console

3. **Check Database Connection**
   - Click "Check DB" button
   - Should show database counts

## 🚨 Common Issues & Solutions

### **Issue: "Database not configured" Error**
- **Cause**: Environment variables not set in Vercel
- **Solution**: Follow setup steps above and redeploy

### **Issue: "supabaseConfigured": false**
- **Cause**: Variables set incorrectly or not deployed
- **Solution**: Check variable names (case-sensitive) and redeploy

### **Issue: Still getting placeholder values**
- **Cause**: Old deployment cached
- **Solution**: Force redeploy from Vercel dashboard

### **Issue: Variables work locally but not on Vercel**
- **Cause**: Local `.env` file vs Vercel environment variables
- **Solution**: Ensure variables are set in Vercel dashboard, not just locally

## 📊 Environment Variable Checklist

- [ ] `NEXT_PUBLIC_SUPABASE_URL` set in Vercel
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` set in Vercel
- [ ] Variables applied to Production environment
- [ ] Project redeployed after setting variables
- [ ] Health check shows `"supabaseConfigured": true`
- [ ] Database connection working

## 🎯 Testing After Setup

1. **Health Check**: Visit `/api/health` - should show database configured
2. **QR Scanner**: Use "Test API" button - should show successful connection
3. **Database Check**: Use "Check DB" button - should show data counts
4. **QR Scanning**: Try scanning a valid QR code - should work without "database not configured" errors

## 🔒 Security Notes

- ✅ **NEXT_PUBLIC_** variables are safe to expose (they're public)
- ✅ **Anon key** is designed to be public (with RLS protection)
- ❌ **Never expose service role key** (keep that private)
- ✅ **Use environment-specific values** for different deployments

## 📞 Still Having Issues?

If you continue to have problems:

1. **Check Vercel Function Logs**
   - Go to Vercel Dashboard → Functions
   - Check logs for API errors

2. **Verify Supabase Project Status**
   - Ensure Supabase project is active
   - Check if there are any service issues

3. **Test Environment Variables**
   - Use the diagnostic tools in the QR scanner
   - Check browser console for detailed error messages

Once environment variables are properly configured, the QR scanner should work perfectly with your Supabase database! 🎉