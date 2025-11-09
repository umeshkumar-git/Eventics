# Quick Email Setup - Resend

## ⚠️ Emails Not Sending? Follow These Steps:

### Step 1: Get Resend API Key (2 minutes)

1. Go to **[resend.com/signup](https://resend.com/signup)**
2. Sign up with your email
3. Verify your email
4. Go to **[resend.com/api-keys](https://resend.com/api-keys)**
5. Click **"Create API Key"**
6. Copy the key (starts with `re_`)

### Step 2: Add to Vercel (1 minute)

1. Go to your Vercel project dashboard
2. Click **Settings** → **Environment Variables**
3. Add these two variables:

```
Name: RESEND_API_KEY
Value: re_your_actual_api_key_here

Name: FROM_EMAIL  
Value: onboarding@resend.dev
```

4. Click **Save**
5. Go to **Deployments** tab
6. Click **"Redeploy"** on the latest deployment

### Step 3: Test

After redeployment:
1. Create a new event
2. Check Vercel logs - you should see:
   - `📧 Resend configured: YES`
   - `✅ Email sent to...`

### Troubleshooting

**Still seeing "Resend not configured"?**
- Make sure you clicked "Save" in Vercel
- Make sure you redeployed after adding the variables
- Check the variable name is exactly `RESEND_API_KEY` (case-sensitive)

**Emails sending but not receiving?**
- Check spam folder
- Verify the recipient email is correct
- Check Resend dashboard: [resend.com/emails](https://resend.com/emails)

**"Invalid from address" error?**
- Use `onboarding@resend.dev` for testing
- Or add and verify your own domain in Resend

### Local Development

Create `.env.local` file:
```bash
RESEND_API_KEY=re_your_api_key_here
FROM_EMAIL=onboarding@resend.dev
```

Restart your dev server after adding these.

## Need Help?

Check the full guide: `RESEND_SETUP.md`
