# 🎉 Eventics - Modern Event Management Platform

A comprehensive, production-ready event management system built with Next.js 15, Supabase, and modern web technologies.

## ✨ Features

### 👥 User Features
- **🔐 Authentication**: Secure sign up/sign in with Supabase Auth
- **📅 Event Discovery**: Browse events with rich details and analytics
- **📝 Smart Registration**: One-click registration with automatic QR code generation
- **📱 QR Code Management**: Receive QR codes via email and view in dashboard
- **🏆 Digital Certificates**: Automatic certificate generation after attendance
- **🔔 Real-time Notifications**: Get notified about events, updates, and reminders
- **📊 Personal Dashboard**: Track your registrations and attendance history

### 🛠️ Admin Features
- **📋 Event Management**: Create, edit, delete events with rich editor
- **📈 Analytics Dashboard**: Interactive charts showing registration trends and metrics
- **📱 Camera QR Scanner**: Real-time QR code scanning with visual feedback
- **👥 Attendance Tracking**: Mark participants as attended with instant notifications
- **🏆 Certificate System**: Generate and distribute certificates automatically
- **📢 Bulk Notifications**: Send announcements to all users or specific groups
- **📊 Real-time Updates**: Live data updates using Supabase subscriptions

## 🚀 Tech Stack

- **Frontend**: Next.js 15 + TypeScript + Tailwind CSS
- **UI Components**: shadcn/ui (modern, accessible components)
- **Backend**: Next.js API Routes with Edge Runtime
- **Database**: Supabase (PostgreSQL) with Row Level Security
- **Authentication**: Supabase Auth with profile management
- **Real-time**: Supabase subscriptions for live updates
- **QR Scanning**: ZXing library for camera-based scanning
- **Email**: Nodemailer + Gmail SMTP with HTML templates
- **Certificate Generation**: PDFKit with custom styling
- **Analytics**: Chart.js + react-chartjs-2 for interactive charts
- **Notifications**: Custom notification system with real-time triggers
- **Cron Jobs**: Automated daily reminders via external services

## Database Schema

### Tables

#### profiles
- `id` (uuid, primary key) - User ID from Supabase Auth
- `email` (text) - User email
- `full_name` (text) - User's full name
- `role` (enum: 'admin' | 'user') - User role
- `created_at` (timestamp) - Account creation time

#### events
- `id` (uuid, primary key) - Event ID
- `title` (text) - Event title
- `description` (text) - Event description
- `date` (date) - Event date
- `time` (time) - Event time
- `location` (text) - Event location
- `max_participants` (integer) - Maximum number of participants
- `created_by` (uuid, foreign key) - Admin who created the event
- `created_at` (timestamp) - Event creation time
- `updated_at` (timestamp) - Last update time

#### registrations
- `id` (uuid, primary key) - Registration ID
- `event_id` (uuid, foreign key) - Reference to events table
- `user_id` (uuid, foreign key) - Reference to profiles table
- `qr_code` (text) - Base64 encoded QR code image
- `attended` (boolean) - Whether user attended the event
- `registered_at` (timestamp) - Registration time

#### notifications
- `id` (uuid, primary key) - Notification ID
- `user_id` (uuid, foreign key) - Reference to profiles table
- `type` (enum) - Notification type (event_created, registration_confirmed, etc.)
- `title` (text) - Notification title
- `message` (text) - Notification message
- `data` (jsonb) - Additional notification data
- `read` (boolean) - Whether notification has been read
- `created_at` (timestamp) - Notification creation time

## Setup Instructions

### 1. Prerequisites
- Node.js 18+ installed
- Supabase account
- Gmail account for SMTP

### 2. Supabase Setup

1. Create a new Supabase project
2. Run the SQL from `database-schema-simple.sql` to create the complete database schema
3. Alternatively, run the following SQL to create the basic schema:

\`\`\`sql
-- Create profiles table
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create events table
CREATE TABLE events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  date DATE NOT NULL,
  time TIME NOT NULL,
  location TEXT NOT NULL,
  max_participants INTEGER NOT NULL DEFAULT 50,
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create registrations table
CREATE TABLE registrations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES events(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  qr_code TEXT NOT NULL,
  attended BOOLEAN DEFAULT FALSE,
  registered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Anyone can view events" ON events FOR SELECT USING (true);
CREATE POLICY "Admins can manage events" ON events FOR ALL USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Users can view all registrations" ON registrations FOR SELECT USING (true);
CREATE POLICY "Users can insert own registrations" ON registrations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can update registrations" ON registrations FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'admin'
  )
);
\`\`\`

3. Get your Supabase URL and anon key from the project settings

### 3. Gmail SMTP Setup

1. Enable 2-factor authentication on your Gmail account
2. Generate an App Password:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate a password for "Mail"
3. Use this app password in your environment variables

### 4. Environment Variables

Create a \`.env.local\` file in the root directory:

\`\`\`env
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
\`\`\`

### 5. Installation

\`\`\`bash
# Install dependencies
npm install

# Run the development server
npm run dev
\`\`\`

### 6. Create Admin User

1. Sign up through the application
2. In Supabase dashboard, go to Table Editor → profiles
3. Find your user and change the \`role\` from 'user' to 'admin'

## Usage

### For Users
1. Sign up/Sign in to the application
2. Browse available events on the dashboard
3. Click "Register for Event" to register
4. Receive QR code via email and view it in dashboard
5. Present QR code at event entrance
6. Download certificate after event completion

### For Admins
1. Access admin panel from the navbar
2. Create new events with all details
3. View event analytics and registrations
4. Use QR scanner to mark attendance
5. Generate and send certificates to attendees

## 🔄 Optional: Automated Reminders Setup

For automated daily event reminders, see `setup-cron.md` for a 5-minute setup guide using cron-job.org (free).

## API Endpoints

- \`GET /api/events\` - Fetch all events
- \`POST /api/events\` - Create new event (admin only)
- \`POST /api/register\` - Register for event
- \`POST /api/scan-qr\` - Scan QR code and mark attendance
- \`POST /api/certificate\` - Generate and download certificate
- \`POST /api/cron/daily-reminders\` - Send daily event reminders (cron job)
- \`GET/POST /api/notifications\` - Manage user notifications

## Development

### Project Structure
\`\`\`
src/
├── app/                    # Next.js app router pages
│   ├── admin/             # Admin dashboard
│   ├── api/               # API routes
│   └── dashboard/         # User dashboard
├── components/            # React components
│   ├── auth/             # Authentication components
│   ├── layout/           # Layout components
│   └── ui/               # shadcn/ui components
└── lib/                  # Utility libraries
    ├── auth.ts           # Authentication helpers
    ├── certificate.ts    # Certificate generation
    ├── email.ts          # Email functionality
    ├── qr-generator.ts   # QR code generation
    └── supabase.ts       # Supabase client
\`\`\`

### Key Features Implementation

1. **QR Code Generation**: Uses the \`qrcode\` library to generate unique QR codes containing event and user information
2. **Email Integration**: Nodemailer with Gmail SMTP for sending registration confirmations and certificates
3. **Certificate Generation**: PDFKit for creating professional certificates
4. **Real-time Updates**: Supabase real-time subscriptions for live data updates
5. **Role-based Access**: Admin and user roles with appropriate permissions

## Deployment

### Vercel Deployment
1. Push code to GitHub
2. Connect repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Environment Variables for Production
Make sure to update \`NEXT_PUBLIC_APP_URL\` to your production domain.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions, please create an issue in the GitHub repository.