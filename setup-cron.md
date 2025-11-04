# 🚀 Quick Cron Setup for Eventics

## Step 1: Generate Security Token
Run this in your terminal:
```bash
node -e "console.log('CRON_SECRET_TOKEN=' + require('crypto').randomBytes(32).toString('hex'))"
```
Copy the output (it will look like: `CRON_SECRET_TOKEN=abc123...`)

## Step 2: Add to Vercel
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your Eventics project
3. Go to **Settings** → **Environment Variables**
4. Click **Add New**
5. Name: `CRON_SECRET_TOKEN`
6. Value: `the_long_token_from_step_1`
7. Click **Save**
8. **Redeploy** your app (go to Deployments → click "..." → Redeploy)

## Step 3: Setup cron-job.org
1. Go to [cron-job.org](https://cron-job.org) and create free account
2. Click **"Create cronjob"**
3. Fill in:
   - **Title**: `Eventics Daily Reminders`
   - **URL**: `https://YOUR-APP-NAME.vercel.app/api/cron/daily-reminders`
   - **Schedule**: Daily at 09:00 (9 AM UTC)
   - **Method**: POST
   - **Headers**: 
     ```
     Content-Type: application/json
     Authorization: Bearer YOUR_TOKEN_FROM_STEP_1
     ```
   - **Body**: `{}`
4. Click **Save** and **Enable**

## Step 4: Test It
```bash
# Replace YOUR-APP-NAME and YOUR-TOKEN with your actual values
curl -X POST https://YOUR-APP-NAME.vercel.app/api/cron/daily-reminders \
  -H "Authorization: Bearer YOUR-TOKEN" \
  -H "Content-Type: application/json"
```

You should get: `{"success":true,"message":"Daily reminders sent successfully"}`

## ✅ Done!
Your Eventics app will now automatically send daily event reminders to users! 🎉

### What happens daily:
- Finds events happening tomorrow
- Sends reminder notifications to registered users
- Users see notifications in the app's notification bell
- Improves event attendance rates

### Troubleshooting:
- Check Vercel function logs if something goes wrong
- Verify the notifications table exists in Supabase
- Make sure users are registered for upcoming events to test