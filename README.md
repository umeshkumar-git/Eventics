# Eventics

An event management platform built with Next.js and Supabase. Handles event creation, user registration, QR-based check-ins, and certificate generation.

## What it does

- Event creation and management for admins
- User registration with QR code generation
- QR code scanning for event check-ins
- Automatic certificate generation for attendees
- Email notifications for event updates
- Analytics dashboard for admins
- Feedback collection from attendees

## Tech Stack

- Next.js 15
- Supabase (PostgreSQL, Auth, Storage)
- TypeScript
- Tailwind CSS
- Radix UI
- SendGrid (emails)
- Chart.js (analytics)

## Prerequisites

- Node.js 18 or higher
- A Supabase account
- SendGrid account (for emails)

## Setup

1. Clone and install dependencies:

```bash
git clone <repository-url>
cd eventics
npm install
```

2. Create a `.env.local` file in the root directory:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SENDGRID_API_KEY=your_sendgrid_api_key
FROM_EMAIL=your_verified_sender_email
```

3. Set up the database:

Run the SQL in `database-schema.sql` in your Supabase SQL editor. This creates all the required tables and storage buckets.

4. Start the development server:

```bash
npm run dev
```

The app will be available at http://localhost:3000

## Project Structure

```
src/
├── app/
│   ├── admin/              # Admin dashboard and scanner
│   │   ├── page.tsx
│   │   └── scanner/
│   ├── api/                # API routes
│   │   ├── admin/
│   │   ├── auth/
│   │   ├── certificate/
│   │   ├── events/
│   │   ├── notifications/
│   │   ├── register/
│   │   └── scan-qr/
│   ├── dashboard/          # User dashboard
│   ├── layout.tsx
│   └── page.tsx            # Login page
│
├── components/
│   ├── admin/              # Admin-specific components
│   │   ├── bulk-notification.tsx
│   │   └── poster-upload.tsx
│   ├── auth/               # Login and auth forms
│   ├── layout/             # Navbar and layout pieces
│   ├── notifications/      # Notification bell, settings
│   ├── ui/                 # Reusable UI components (button, card, dialog, etc.)
│   ├── analytics-charts.tsx
│   ├── certificate-download.tsx
│   └── qr-scanner.tsx
│
└── lib/
    ├── auth.ts             # Auth utilities
    ├── auth-api.ts         # Auth API helpers
    ├── auth-server.ts      # Server-side auth
    ├── certificate.ts      # Certificate generation
    ├── email-service.ts    # SendGrid integration
    ├── email-templates.ts  # Email templates
    ├── notifications.ts    # Notification logic
    ├── qr-generator.ts     # QR code generation
    ├── storage.ts          # File storage utilities
    ├── supabase.ts         # Supabase client
    └── utils.ts            # General utilities
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Database

The app uses these main tables in Supabase:

- `profiles` - User information
- `events` - Event details
- `registrations` - User-event registrations
- `notifications` - User notifications
- `feedback` - Event feedback from attendees

Check `database-schema.sql` for the full schema including RLS policies and storage setup.

To add the feedback feature, run `feedback-schema.sql` in your Supabase SQL Editor.

## Deployment

Works out of the box with Vercel:

1. Push to GitHub
2. Import in Vercel
3. Add your environment variables
4. Deploy

## License

MIT
