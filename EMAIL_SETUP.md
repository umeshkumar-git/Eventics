# Email Setup - Simple Guide

## 1. Sign Up for SendGrid (2 minutes)

Go to: https://signup.sendgrid.com/
- Sign up with your email
- Verify your email

## 2. Verify Sender (3 minutes)

1. Go to: https://app.sendgrid.com/settings/sender_auth
2. Click **"Verify a Single Sender"**
3. Fill in:
   - From Email: `noreply@eventics.vashu.in`
   - From Name: `Eventics`
   - Reply To: same email
   - Address: any address
4. Click **"Create"**
5. Check your email and click verification link

## 3. Create API Key (1 minute)

1. Go to: https://app.sendgrid.com/settings/api_keys
2. Click **"Create API Key"**
3. Name: `Eventics`
4. Permissions: **Full Access**
5. Click **"Create & View"**
6. **COPY THE KEY** (starts with `SG.`)

## 4. Add to Vercel (1 minute)

Vercel → Settings → Environment Variables:

```
SENDGRID_API_KEY = SG.your_key_here
FROM_EMAIL = noreply@eventics.vashu.in
```

Select all environments, click Save.

## 5. Deploy

Push code and deploy. Done!

## Test

Send a bulk notification - emails will work immediately.

## Free Tier

- 100 emails/day
- Perfect for testing
