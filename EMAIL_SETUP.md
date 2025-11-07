# Email Notifications Setup

## Gmail SMTP Configuration

To enable email notifications, you need to set up Gmail SMTP with an App Password.

### Step 1: Generate Gmail App Password

1. Go to your Google Account settings: https://myaccount.google.com/
2. Navigate to **Security** → **2-Step Verification** (enable if not already enabled)
3. Scroll down to **App passwords**
4. Click **Select app** → Choose **Mail**
5. Click **Select device** → Choose **Other (Custom name)**
6. Enter "Eventics" and click **Generate**
7. Copy the 16-character password (remove spaces)

### Step 2: Add Environment Variables

Add these variables to your `.env.local` file:

```env
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=your-16-character-app-password
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

For Vercel deployment, add these in your project settings under **Environment Variables**.

### Step 3: Test Email Notifications

Email notifications are automatically sent for:

1. **New Event Created** - All users receive an email about the new event
2. **Registration Confirmed** - User receives confirmation with QR code
3. **Event Reminders** - Registered users get reminders 24 hours before
4. **Bulk Notifications** - Admin can send announcements to all users

### Email Features

- ✅ Beautiful HTML email templates
- ✅ Responsive design for mobile and desktop
- ✅ QR code embedded in registration emails
- ✅ Batch sending to avoid rate limits (10 emails per batch)
- ✅ Automatic retry and error handling
- ✅ Plain text fallback for email clients that don't support HTML

### Troubleshooting

**Emails not sending?**
- Check that `GMAIL_USER` and `GMAIL_APP_PASSWORD` are set correctly
- Verify 2-Step Verification is enabled on your Google account
- Check server logs for error messages
- Make sure the App Password doesn't have spaces

**Rate Limiting?**
- Gmail has a limit of ~500 emails per day for free accounts
- Emails are sent in batches of 10 with 1-second delays
- Consider upgrading to Google Workspace for higher limits

**Testing Locally?**
- Make sure `.env.local` file exists in the project root
- Restart your development server after adding environment variables
- Check console logs for email sending status

### Email Templates

All email templates are located in `src/lib/email.ts` and can be customized:

- `eventCreated()` - New event announcement
- `registrationConfirmed()` - Registration confirmation with QR code
- `eventReminder()` - Event reminder 24 hours before
- `bulkNotification()` - Admin announcements

### Security Notes

- Never commit `.env.local` to version control
- Use App Passwords, not your actual Gmail password
- Rotate App Passwords periodically
- Monitor your Gmail account for suspicious activity
