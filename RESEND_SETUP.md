# Resend Email Setup for Eventics

## Why Resend?

Resend is a modern email API built specifically for developers and serverless environments like Vercel. Unlike Gmail SMTP, it:
- ✅ Works perfectly in serverless (no timeouts)
- ✅ Fast and reliable delivery
- ✅ Free tier: 3,000 emails/month, 100 emails/day
- ✅ No complex SMTP configuration
- ✅ Built-in email tracking and analytics

## Setup Instructions

### 1. Create a Resend Account

1. Go to [resend.com](https://resend.com)
2. Sign up for a free account
3. Verify your email

### 2. Get Your API Key

1. Go to [API Keys](https://resend.com/api-keys)
2. Click "Create API Key"
3. Give it a name (e.g., "Eventics Production")
4. Copy the API key (starts with `re_`)

### 3. Add Domain (Optional but Recommended)

**For testing:** You can use `onboarding@resend.dev` (default)

**For production:**
1. Go to [Domains](https://resend.com/domains)
2. Click "Add Domain"
3. Enter your domain (e.g., `eventics.com`)
4. Add the DNS records shown to your domain provider
5. Wait for verification (usually 5-10 minutes)
6. Use emails like `noreply@yourdomain.com`

### 4. Configure Environment Variables

Add these to your Vercel project:

```bash
RESEND_API_KEY=re_your_api_key_here
FROM_EMAIL=onboarding@resend.dev  # or noreply@yourdomain.com
```

**In Vercel Dashboard:**
1. Go to your project settings
2. Navigate to "Environment Variables"
3. Add:
   - `RESEND_API_KEY` = your API key
   - `FROM_EMAIL` = `onboarding@resend.dev` (or your verified domain email)
4. Redeploy your application

**For local development (.env.local):**
```bash
RESEND_API_KEY=re_your_api_key_here
FROM_EMAIL=onboarding@resend.dev
```

### 5. Remove Old Gmail Variables (Optional)

You can remove these from Vercel:
- `GMAIL_USER`
- `GMAIL_APP_PASSWORD`

## Testing

After setup, test by:
1. Creating a new event (should send emails to all users)
2. Registering for an event (should send confirmation email)
3. Updating an event (should send update emails to registered users)

Check the Vercel logs to see email delivery status.

## Resend Dashboard

Monitor your emails at [resend.com/emails](https://resend.com/emails):
- See delivery status
- View email content
- Check bounce/spam rates
- Track opens and clicks (if enabled)

## Free Tier Limits

- **3,000 emails/month**
- **100 emails/day**
- Perfect for small to medium events

If you need more, Resend has affordable paid plans starting at $20/month for 50,000 emails.

## Troubleshooting

### "Resend not configured" error
- Make sure `RESEND_API_KEY` is set in Vercel environment variables
- Redeploy after adding the variable

### Emails not sending
- Check Vercel logs for error messages
- Verify your API key is correct
- Check Resend dashboard for delivery status

### "Invalid from address" error
- Use `onboarding@resend.dev` for testing
- Or verify your custom domain first

## Support

- Resend Docs: [resend.com/docs](https://resend.com/docs)
- Resend Support: [resend.com/support](https://resend.com/support)




REDACTED_RESEND_API_KEY