# Eventics Setup Guide

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Setup
Copy the `.env.local` file and fill in your credentials:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here

# Email Configuration (Gmail SMTP)
EMAIL_USER=your_gmail_address@gmail.com
EMAIL_PASS=your_gmail_app_password_here

# App Configuration
NEXTAUTH_SECRET=your_nextauth_secret_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Database Setup

1. **Create a Supabase project** at https://supabase.com
2. **Go to SQL Editor** in your Supabase dashboard
3. **Copy and paste** the contents of `database-schema.sql`
4. **Click "Run"** to execute the SQL script

The script will:
- Clean up any existing tables automatically
- Create all required tables (profiles, events, registrations)
- Set up proper permissions and triggers
- Disable RLS for easier development

**Verification:**
- After running the script, you should see "Setup complete!" message
- Run `verify-setup.sql` to double-check everything is working

### 4. Supabase Authentication Setup (Important!)

**Disable Email Confirmation for Development:**
1. In your Supabase dashboard, go to **Authentication** → **Settings**
2. Scroll down to **Email Auth** section
3. **Turn OFF** "Enable email confirmations"
4. Click **Save**

This allows users to sign in immediately without email verification during development.

### 5. Gmail SMTP Setup (Optional)
1. Enable 2-factor authentication on Gmail
2. Go to Google Account → Security → 2-Step Verification → App passwords
3. Generate an app password for "Mail"
4. Use this password in EMAIL_PASS (not your regular Gmail password)

### 6. Run the Application
```bash
npm run dev
```

Visit http://localhost:3000

### 7. Create Admin User
1. Sign up through the application (profile will be created automatically)
2. In Supabase dashboard → SQL Editor, run:
   ```sql
   UPDATE profiles SET role = 'admin' WHERE email = 'your-email@example.com';
   ```
3. Replace 'your-email@example.com' with your actual email
4. Refresh the application to see admin features

## Features Overview

### User Flow
1. **Sign Up/Login** → Authentication page
2. **Dashboard** → View and register for events
3. **QR Code** → Receive via email and view in dashboard
4. **Certificate** → Download after attending event

### Admin Flow
1. **Admin Dashboard** → Manage events
2. **Create Events** → Add new events
3. **QR Scanner** → Mark attendance
4. **Analytics** → View registration stats
5. **Certificate Management** → Generate certificates

## Project Structure
```
src/
├── app/
│   ├── admin/          # Admin pages
│   ├── api/            # API routes
│   ├── dashboard/      # User dashboard
│   └── page.tsx        # Auth page
├── components/
│   ├── auth/           # Auth components
│   ├── layout/         # Layout components
│   └── ui/             # shadcn/ui components
└── lib/                # Utilities
    ├── auth.ts         # Auth helpers
    ├── certificate.ts  # PDF generation
    ├── email.ts        # Email sending
    ├── qr-generator.ts # QR code creation
    └── supabase.ts     # Database client
```

## Troubleshooting

### Common Issues

1. **"Email not confirmed" Error**
   - Go to Supabase Dashboard → Authentication → Settings
   - Turn OFF "Enable email confirmations" 
   - This allows immediate login without email verification
   - For production, you can enable this and set up proper email templates

2. **"Row violates row-level security policy" Error**
   - Use `supabase-schema-simple.sql` for development (RLS disabled)
   - Or use `supabase-schema-fixed.sql` and run `debug-triggers.sql` to check triggers
   - If still having issues, manually disable RLS: `ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;`
   - The app has multiple fallback methods for profile creation

2. **Supabase Connection Error**
   - Check your URL and keys in `.env.local`
   - Ensure RLS policies are set up correctly
   - Verify your Supabase project is active

3. **Profile Not Created on Signup**
   - Run `debug-triggers.sql` to check if triggers exist
   - Check browser console for JavaScript errors
   - Try the simple schema without RLS first
   - The app has multiple fallback methods:
     1. Database trigger (automatic)
     2. Manual creation in signup function
     3. API endpoint backup
   - Check Supabase logs in the dashboard for errors

4. **Email Not Sending**
   - Verify Gmail app password (not regular password)
   - Check if 2FA is enabled on Gmail account
   - Test with a simple email first

5. **QR Code Not Generating**
   - Check browser console for errors
   - Ensure qrcode package is installed
   - Verify registration was successful

6. **Certificate Download Fails**
   - Check if user attended the event
   - Verify PDFKit is working properly
   - Ensure user has proper permissions

### Development Tips

1. **Database Changes**
   - Always update the schema file
   - Test with fresh data

2. **Email Testing**
   - Use a test Gmail account
   - Check spam folder

3. **QR Code Testing**
   - Use online QR readers to verify codes
   - Test with different devices

## Next Steps

1. **Production Deployment**
   - Deploy to Vercel/Netlify
   - Update environment variables
   - Set up custom domain

2. **Enhancements**
   - Add real camera QR scanning
   - Implement push notifications
   - Add event categories
   - Create mobile app

3. **Security**
   - Add rate limiting
   - Implement CAPTCHA
   - Add audit logging

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review Supabase documentation
3. Check Next.js documentation
4. Create an issue in the repository