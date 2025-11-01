# 🚀 Deployment Guide - Vercel

## Pre-deployment Checklist

### 1. Environment Variables
Make sure your `.env.local` is properly configured:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_gmail_app_password
NEXTAUTH_SECRET=your_random_secret
NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app
```

### 2. Database Setup
- Ensure your Supabase database is set up with `database-schema.sql`
- Verify tables exist and RLS is properly configured
- Test that you can create users and events

## Vercel Deployment Steps

### 1. Push to GitHub
```bash
git add .
git commit -m "Ready for deployment"
git push origin main
```

### 2. Connect to Vercel
1. Go to [vercel.com](https://vercel.com)
2. Sign in with GitHub
3. Click "New Project"
4. Import your repository
5. **IMPORTANT**: Set Root Directory to `eventics` (not the repo root)
6. Framework Preset should auto-detect as "Next.js"
7. Click "Deploy"

### 3. Environment Variables in Vercel (CRITICAL!)
1. In Vercel dashboard, go to your project
2. Click "Settings" → "Environment Variables"
3. **MUST ADD** these variables (build will fail without them):
   - `NEXT_PUBLIC_SUPABASE_URL` (your Supabase project URL)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (your Supabase anon key)
   - `SUPABASE_SERVICE_ROLE_KEY` (your Supabase service role key)
   - `EMAIL_USER` (your Gmail address)
   - `EMAIL_PASS` (your Gmail app password)
   - `NEXTAUTH_SECRET` (any random string)
   - `NEXT_PUBLIC_APP_URL` (your Vercel domain, e.g., https://your-app.vercel.app)

**⚠️ Without these environment variables, the build will fail with "supabaseUrl is required" error.**

### 4. Deploy
1. Click "Deploy" in Vercel
2. Wait for build to complete
3. Test your deployed application

## Build Fixes Applied

The following fixes were applied to resolve Vercel build issues:

### 1. Runtime Configuration
- Added `export const runtime = 'nodejs'` to API routes that use:
  - PDFKit (certificate generation)
  - Nodemailer (email sending)

### 2. Buffer Type Fixes
- Fixed NextResponse Buffer type issues
- Used `new Uint8Array(buffer)` for proper type compatibility

### 3. Dynamic Imports
- Used dynamic imports for PDFKit to avoid build-time issues
- Ensures compatibility with serverless environment

## Post-Deployment

### 1. Update Supabase Settings
1. In Supabase dashboard → Authentication → Settings
2. Add your Vercel domain to "Site URL"
3. Add your domain to "Redirect URLs"

### 2. Test Core Features
- [ ] User signup/login
- [ ] Profile creation
- [ ] Event creation (admin)
- [ ] Event registration
- [ ] QR code generation
- [ ] Email sending
- [ ] Certificate generation

### 3. Create Admin User
1. Sign up through your deployed app
2. In Supabase → SQL Editor, run:
   ```sql
   UPDATE profiles SET role = 'admin' WHERE email = 'your-email@example.com';
   ```

## Troubleshooting

### Build Errors
- **"supabaseUrl is required"**: Add environment variables in Vercel Settings
- **"No Next.js version detected"**: Set Root Directory to `eventics` in Vercel
- **"Function Runtimes must have a valid version"**: Removed conflicting vercel.json
- **"createTransporter does not exist"**: Fixed - should be `createTransport`
- **Buffer type errors**: Fixed with Uint8Array conversion
- **PDFKit errors**: Fixed with dynamic imports and Node.js runtime
- **Email errors**: Fixed with Node.js runtime configuration

### Runtime Errors
- **Database connection**: Check environment variables
- **Email not sending**: Verify Gmail app password
- **QR codes not generating**: Check browser console

### Performance
- Certificate generation may be slower on serverless
- Consider caching for frequently accessed data
- Monitor Vercel function execution times

## Custom Domain (Optional)

1. In Vercel dashboard → Settings → Domains
2. Add your custom domain
3. Update `NEXT_PUBLIC_APP_URL` environment variable
4. Update Supabase redirect URLs

## Monitoring

- Use Vercel Analytics for performance monitoring
- Check Vercel Function logs for API errors
- Monitor Supabase logs for database issues

---

**Your Eventics app should now be live and fully functional on Vercel!** 🎉