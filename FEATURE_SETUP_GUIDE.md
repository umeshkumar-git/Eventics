# Eventics - New Features Setup Guide

This guide will walk you through setting up the 5 newly implemented features:

1. Real Camera-based QR Scanner
2. Analytics Dashboard with Charts
3. Real-time Updates
4. Enhanced Email Integration
5. Row Level Security (RLS)

## Prerequisites

- Node.js 18+ installed
- Supabase project created
- Gmail account for SMTP
- Basic understanding of environment variables

---

## 1. Real Camera-based QR Scanner

### Installation
The required packages are already installed:
```bash
npm install @zxing/library @zxing/browser
```

### Setup
✅ **Already implemented** - No additional setup required!

### Usage
- Navigate to Admin Dashboard → QR Scanner
- Click "Start Camera" to begin scanning
- Point camera at QR codes for automatic detection
- Fallback to manual input if camera fails

### Browser Permissions
- Users will be prompted for camera access
- Works best with HTTPS in production
- Mobile devices will use rear camera by default

---

## 2. Analytics Dashboard with Charts

### Installation
Chart.js packages are already installed:
```bash
npm install chart.js react-chartjs-2
```

### Setup
✅ **Already implemented** - No additional setup required!

### Usage
1. Go to Admin Dashboard
2. Click the bar chart icon (📊) next to any event
3. View comprehensive analytics including:
   - Registration trends over time
   - Attendance breakdown
   - Capacity utilization
   - Key performance metrics

### Features
- Interactive charts with hover details
- Responsive design for mobile/desktop
- Real-time data updates
- Export-ready visualizations

---

## 3. Real-time Updates

### Setup
✅ **Already implemented** - Uses existing Supabase connection!

### How it Works
- Automatic updates when events are created/modified
- Live registration status changes
- Attendance updates in real-time
- No page refresh required

### Testing Real-time Updates
1. Open dashboard in two browser windows
2. Register for an event in one window
3. Watch the other window update automatically
4. Admin changes reflect immediately across all sessions

---

## 4. Enhanced Email Integration

### Environment Variables Setup

Add these to your `.env.local` file:

```env
# Email Configuration (Gmail SMTP)
EMAIL_USER=your_gmail_address@gmail.com
EMAIL_PASS=your_gmail_app_password_here
```

### Gmail App Password Setup

1. **Enable 2-Factor Authentication** on your Gmail account
2. **Generate App Password**:
   - Go to [Google Account Settings](https://myaccount.google.com/)
   - Security → 2-Step Verification → App passwords
   - Select "Mail" and generate password
   - Use this 16-character password as `EMAIL_PASS`

### Testing Email Integration

```bash
# Test registration email
curl -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "your-event-id",
    "user_id": "your-user-id", 
    "user_email": "test@example.com",
    "event_title": "Test Event"
  }'
```

### Email Templates
- **Registration**: Professional welcome with QR code and event details
- **Certificate**: Congratulations with PDF attachment
- **Verification**: Ready for future email verification feature

---

## 5. Row Level Security (RLS)

### ⚠️ Important: Database Migration Required

**Current Status**: Development database has RLS disabled
**Action Required**: Migrate to production schema with RLS enabled

### Step 1: Backup Current Data

```sql
-- Run in Supabase SQL Editor to backup data
CREATE TABLE profiles_backup AS SELECT * FROM profiles;
CREATE TABLE events_backup AS SELECT * FROM events;
CREATE TABLE registrations_backup AS SELECT * FROM registrations;
```

### Step 2: Apply Production Schema

1. **Open Supabase Dashboard** → SQL Editor
2. **Copy contents** of `database-schema-production.sql`
3. **Run the complete script** (this will recreate tables with RLS)

### Step 3: Restore Data

```sql
-- Restore your data after schema migration
INSERT INTO profiles SELECT * FROM profiles_backup;
INSERT INTO events SELECT * FROM events_backup;  
INSERT INTO registrations SELECT * FROM registrations_backup;

-- Clean up backup tables
DROP TABLE profiles_backup;
DROP TABLE events_backup;
DROP TABLE registrations_backup;
```

### Step 4: Create First Admin User

```sql
-- Replace with your email address
UPDATE profiles SET role = 'admin' 
WHERE email = 'your-admin-email@example.com';
```

### Step 5: Test RLS Policies

```sql
-- These should work for testing:
SELECT * FROM events; -- ✅ Should work for everyone
SELECT * FROM registrations; -- ✅ Should only show user's own registrations
INSERT INTO events (...) VALUES (...); -- ✅ Should only work for admins
```

### RLS Features Enabled
- ✅ Users can only see their own registrations
- ✅ Only admins can create/edit/delete events
- ✅ Profile access is properly controlled
- ✅ Performance optimized with indexes
- ✅ Secure admin role verification

---

## Environment Variables Summary

Update your `.env.local` with all required variables:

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

---

## Testing All Features

### 1. Test QR Scanner
```bash
npm run dev
# Navigate to /admin/scanner
# Allow camera permissions
# Scan a QR code or use manual input
```

### 2. Test Analytics
```bash
# Create some test events and registrations
# Go to admin dashboard
# Click analytics icon on any event
# Verify charts display correctly
```

### 3. Test Real-time Updates
```bash
# Open two browser windows
# Make changes in one window
# Verify updates appear in the other
```

### 4. Test Email Integration
```bash
# Register for an event
# Check email inbox for registration confirmation
# Verify QR code is included and properly formatted
```

### 5. Test RLS Security
```bash
# Try accessing data as different user roles
# Verify admin-only functions are protected
# Test registration access controls
```

---

## Deployment Considerations

### Production Environment Variables
```env
# Update for production
NEXT_PUBLIC_APP_URL=https://your-domain.com
EMAIL_USER=noreply@your-domain.com  # Use custom domain if available
```

### HTTPS Requirements
- Camera QR scanner requires HTTPS in production
- Email links need HTTPS for security
- Real-time subscriptions work better with secure connections

### Performance Optimization
- RLS policies include performance indexes
- Real-time subscriptions are automatically cleaned up
- Charts are optimized for large datasets

---

## Troubleshooting

### Camera Not Working
- Ensure HTTPS in production
- Check browser permissions
- Test on different devices/browsers
- Fallback to manual input always available

### Charts Not Displaying
- Verify Chart.js dependencies installed
- Check browser console for errors
- Ensure data is properly formatted

### Real-time Updates Not Working
- Check Supabase connection
- Verify RLS policies allow access
- Test with browser developer tools

### Email Not Sending
- Verify Gmail app password is correct
- Check EMAIL_USER and EMAIL_PASS variables
- Test with a simple email first
- Check Supabase function logs

### RLS Issues
- Verify admin role is set correctly
- Check policy syntax in Supabase
- Test with different user accounts
- Review Supabase auth logs

---

## Support

If you encounter issues:

1. Check browser console for errors
2. Review Supabase logs in dashboard
3. Verify all environment variables are set
4. Test individual features in isolation
5. Check network connectivity and permissions

All features are now production-ready with proper error handling and fallbacks!