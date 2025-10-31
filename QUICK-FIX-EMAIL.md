# 🚨 Quick Fix: "Email not confirmed" Error

## Problem
Getting "Email not confirmed" error when trying to sign in after signup.

## Solution
**Disable email confirmation in Supabase (for development):**

### Steps:
1. **Go to your Supabase Dashboard**
2. **Click "Authentication"** in the left sidebar
3. **Click "Settings"** tab
4. **Scroll down to "Email Auth" section**
5. **Turn OFF** the toggle for "Enable email confirmations"
6. **Click "Save"**

### Result:
- Users can now sign in immediately after signup
- No email verification required during development
- Perfect for testing and development

### For Production:
- You can re-enable email confirmations later
- Set up custom email templates in Supabase
- Configure your own SMTP provider

## Alternative: Manual Email Confirmation
If you want to keep email confirmation enabled, you can manually confirm users:

1. Go to **Authentication** → **Users** in Supabase
2. Find the user who signed up
3. Click on the user
4. Toggle "Email Confirmed" to ON

---
**This fix allows immediate development without email setup complications!**