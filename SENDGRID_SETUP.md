# SendGrid Setup for Eventics

## Why SendGrid Instead of Resend?

Resend has network connectivity issues with Vercel in certain regions. SendGrid works reliably with Vercel.

- ✅ Works perfectly with Vercel
- ✅ Free tier: 100 emails/day
- ✅ No network issues
- ✅ Easy setup

## Setup Instructions (5 minutes)

### 1. Create SendGrid Account

1. Go to [sendgrid.com/free](https://signup.sendgrid.com/)
2. Sign up for free account
3. Verify your email

### 2. Create Sender Identity

1. Go to [Settings → Sender Authentication](https://app.sendgrid.com/settings/sender_auth)
2. Click **"Verify a Single Sender"**
3. Fill in:
   - From Name: `Eventics`
   - From Email: `noreply@eventics.vashu.in` (or any email you own)
   - Reply To: same as From Email
   - Company Address: your address
4. Click **"Create"**
5. Check your email and click the verification link

### 3. Create API Key

1. Go to [Settings → API Keys](https://app.sendgrid.com/settings/api_keys)
2. Click **"Create API Key"**
3. Name: `Eventics Production`
4. Permissions: **"Full Access"** (or "Mail Send" only)
5. Click **"Create & View"**
6. **COPY THE API KEY** (starts with `SG.`)
7. Save it somewhere safe (you can only see it once)

### 4. Add to Vercel

Go to Vercel → Settings → Environment Variables → Add:

```
Name: SENDGRID_API_KEY
Value: SG.your_api_key_here

Name: FROM_EMAIL
Value: noreply@eventics.vashu.in
```

Make sure to select all environments (Production, Preview, Development).

### 5. Update Code

Replace the import in `src/lib/notification-triggers.ts`:

Change:
```typescript
import { EmailService, EmailTemplates, EmailOptions } from './email'
```

To:
```typescript
import { EmailService, EmailOptions } from './email-sendgrid'
import { EmailTemplates } from './email'
```

### 6. Redeploy

1. Commit and push changes
2. Vercel will auto-deploy
3. Test by sending a bulk notification

## Testing

After setup:
1. Send a bulk notification
2. Check logs - you should see: `✅ Email sent successfully`
3. Check your inbox!

## Troubleshooting

### "SENDGRID_API_KEY not set"
- Make sure you added it to Vercel environment variables
- Redeploy after adding the variable

### "Sender identity not verified"
- Check your email for verification link from SendGrid
- Click the link to verify

### Emails going to spam
- Add SPF/DKIM records (SendGrid will show you how)
- Or use SendGrid's domain authentication

## Free Tier Limits

- **100 emails per day**
- Perfect for testing and small events
- Upgrade to paid plan for more: $19.95/month for 50,000 emails

## Support

- SendGrid Docs: [docs.sendgrid.com](https://docs.sendgrid.com)
- SendGrid Support: [support.sendgrid.com](https://support.sendgrid.com)
