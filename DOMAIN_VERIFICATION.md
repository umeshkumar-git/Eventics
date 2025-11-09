# Domain Verification for Resend

## Why You Need This

Resend free tier can **only send to your own email** (`github@vashu.in`) for testing.

To send emails to all users, you must verify a domain.

## Option 1: Use a Free Domain (Easiest)

If you don't have a domain, get a free one:

1. **Freenom** (free .tk, .ml, .ga domains): https://freenom.com
2. **InfinityFree** (free subdomain): https://infinityfree.net
3. Or buy a cheap domain (~$10/year) from Namecheap, GoDaddy, etc.

## Option 2: Verify Your Existing Domain

### Step 1: Add Domain to Resend

1. Go to: https://resend.com/domains
2. Click **"Add Domain"**
3. Enter your domain (e.g., `eventics.com` or `yourdomain.com`)
4. Click **"Add"**

### Step 2: Add DNS Records

Resend will show you DNS records to add. You need to add these to your domain provider:

**Example records:**
```
Type: TXT
Name: _resend
Value: resend-verify=abc123...

Type: MX
Name: @
Value: feedback-smtp.us-east-1.amazonses.com
Priority: 10
```

### Step 3: Add Records to Your Domain Provider

**For Namecheap:**
1. Go to Domain List → Manage
2. Advanced DNS
3. Add New Record
4. Copy values from Resend

**For GoDaddy:**
1. My Products → DNS
2. Add → TXT/MX
3. Copy values from Resend

**For Cloudflare:**
1. DNS → Add record
2. Copy values from Resend

### Step 4: Wait for Verification

- Usually takes 5-15 minutes
- Resend will show "Verified" when done
- You'll get an email confirmation

### Step 5: Update Your Code

Once verified, update Vercel environment variable:

```
FROM_EMAIL=noreply@yourdomain.com
```

Or any email using your verified domain.

## Current Workaround (Testing Only)

For now, the code is set to only send to `github@vashu.in`.

To test:
1. Make sure you're registered with that email
2. Create events and you'll receive emails
3. Other users won't receive emails until domain is verified

## Need Help?

- Resend Docs: https://resend.com/docs/dashboard/domains/introduction
- Resend Support: https://resend.com/support
