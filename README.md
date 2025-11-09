# Eventics - Event Management Platform

A modern, minimalist event management platform built with Next.js, Supabase, and TypeScript.

## Features

- **Event Management**: Create, edit, and manage events
- **User Registration**: Users can register for events and receive QR codes
- **QR Code Scanning**: Admin QR scanner for event check-ins
- **Notifications**: Real-time notifications for event updates
- **Certificate Generation**: Automatic certificate generation for attended events
- **Admin Dashboard**: Comprehensive admin panel for event management
- **Dark Theme**: Clean, minimalist black theme throughout

## Tech Stack

- **Framework**: Next.js 15
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI
- **TypeScript**: Full type safety

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd eventics
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env.local` file with:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
RESEND_API_KEY=your_resend_api_key
FROM_EMAIL=onboarding@resend.dev
```

For email setup, see `RESEND_SETUP.md` for detailed instructions.

4. Set up the database:
Follow the instructions in `DATABASE-SETUP.md` to:
- Create the storage bucket
- Run the complete database schema (`database-schema.sql`)
- Create your first admin user

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
src/
├── app/
│   ├── admin/          # Admin dashboard
│   ├── api/            # API routes
│   ├── dashboard/      # User dashboard
│   └── page.tsx        # Login page
├── components/
│   ├── admin/          # Admin components
│   ├── auth/           # Authentication components
│   ├── layout/         # Layout components
│   ├── notifications/  # Notification components
│   └── ui/             # UI components
└── lib/
    ├── auth.ts         # Authentication utilities
    ├── notifications.ts # Notification system
    ├── storage.ts      # File storage utilities
    └── supabase.ts     # Supabase client
```

## Key Features

### For Users
- Browse and register for events
- Receive QR codes for registered events
- Get notifications about event updates
- Download certificates for attended events

### For Admins
- Create and manage events
- Upload event posters
- Scan QR codes for check-ins
- View analytics and statistics
- Send bulk notifications
- Manage user registrations

## API Routes

- `/api/auth/*` - Authentication endpoints
- `/api/events/*` - Event management
- `/api/notifications/*` - Notification system
- `/api/scan-qr` - QR code scanning
- `/api/certificate` - Certificate generation
- `/api/admin/*` - Admin operations

## Database Schema

The application uses Supabase with the following main tables:
- `profiles` - User profiles
- `events` - Event information
- `registrations` - Event registrations
- `notifications` - User notifications

See `database-schema.sql` for the complete schema (includes storage setup) and `DATABASE-SETUP.md` for setup instructions.

## Deployment

The application is optimized for deployment on Vercel:

1. Push your code to GitHub
2. Import the project in Vercel
3. Add environment variables
4. Deploy

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
