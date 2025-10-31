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
1. Create a Supabase project at https://supabase.com
2. Go to SQL Editor in your Supabase dashboard
3. Copy and paste the contents of `supabase-schema.sql`
4. Run the SQL to create all tables and policies

### 4. Gmail SMTP Setup
1. Enable 2-factor authentication on Gmail
2. Go to Google Account → Security → 2-Step Verification → App passwords
3. Generate an app password for "Mail"
4. Use this password in EMAIL_PASS (not your regular Gmail password)

### 5. Run the Application
```bash
npm run dev
```

Visit http://localhost:3000

### 6. Create Admin User
1. Sign up through the application
2. In Supabase dashboard → Table Editor → profiles
3. Find your user and change `role` from 'user' to 'admin'
4. Refresh the application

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

1. **Supabase Connection Error**
   - Check your URL and keys in `.env.local`
   - Ensure RLS policies are set up correctly

2. **Email Not Sending**
   - Verify Gmail app password (not regular password)
   - Check if 2FA is enabled on Gmail account

3. **QR Code Not Generating**
   - Check browser console for errors
   - Ensure qrcode package is installed

4. **Certificate Download Fails**
   - Check if user attended the event
   - Verify PDFKit is working properly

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