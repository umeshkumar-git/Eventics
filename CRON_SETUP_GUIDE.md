# ⏰ Cron Job Setup for Event Reminders

## Overview
To send daily event reminders, you need to set up a cron job that calls the reminder API endpoint daily.

## 🚀 Setup Options

### Option 1: Vercel Cron (Recommended for Vercel deployments)

Create `vercel.json` in your project root:

```json
{
  "crons": [
    {
      "path": "/api/cron/daily-reminders",
      "schedule": "0 9 * * *"
    }
  ]
}
```

This runs daily at 9:00 AM UTC.

### Option 2: GitHub Actions (Free)

Create `.github/workflows/daily-reminders.yml`:

```yaml
name: Daily Event Reminders
on:
  schedule:
    - cron: '0 9 * * *'  # 9:00 AM UTC daily
  workflow_dispatch:  # Allow manual trigger

jobs:
  send-reminders:
    runs-on: ubuntu-latest
    steps:
      - name: Send Daily Reminders
        run: |
          curl -X POST https://your-domain.com/api/cron/daily-reminders \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET_TOKEN }}" \
            -H "Content-Type: application/json"
```

### Option 3: External Cron Service

Use services like:
- **cron-job.org** (free)
- **EasyCron** (free tier)
- **Zapier** (scheduled zaps)

Set up a daily HTTP POST request to:
```
https://your-domain.com/api/cron/daily-reminders
```

### Option 4: Server Cron (If you have a server)

Add to your server's crontab:
```bash
# Edit crontab
crontab -e

# Add this line (runs daily at 9 AM)
0 9 * * * curl -X POST https://your-domain.com/api/cron/daily-reminders
```

## 🔒 Security Setup

### Environment Variables
Add to your `.env.local` and production environment:

```env
# Optional: Secure your cron endpoint
CRON_SECRET_TOKEN=your_secure_random_token_here
```

### Secure the Endpoint
The cron endpoint checks for the authorization header:
```javascript
const authHeader = request.headers.get('authorization')
const expectedToken = process.env.CRON_SECRET_TOKEN

if (expectedToken && authHeader !== `Bearer ${expectedToken}`) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
```

## 🧪 Testing

### Manual Test
```bash
# Test the cron endpoint manually
curl -X POST http://localhost:3000/api/cron/daily-reminders \
  -H "Content-Type: application/json"

# With authentication (if CRON_SECRET_TOKEN is set)
curl -X POST http://localhost:3000/api/cron/daily-reminders \
  -H "Authorization: Bearer your_token_here" \
  -H "Content-Type: application/json"
```

### Check Endpoint Status
```bash
# GET request to check if endpoint is active
curl https://your-domain.com/api/cron/daily-reminders
```

## 📅 Cron Schedule Examples

```bash
# Every day at 9 AM UTC
0 9 * * *

# Every day at 6 AM UTC (good for morning reminders)
0 6 * * *

# Twice daily (9 AM and 6 PM UTC)
0 9,18 * * *

# Every weekday at 8 AM UTC
0 8 * * 1-5

# Every hour (for testing)
0 * * * *
```

## 🎯 What the Cron Job Does

### Daily Reminder Process
1. **Finds events** happening tomorrow
2. **Gets registered users** who haven't attended yet
3. **Sends reminder notifications** with event details
4. **Logs results** for monitoring

### Notification Content
- **Title**: "⏰ Event Reminder"
- **Message**: "Event starts in 24 hours. Get ready to join us!"
- **Includes**: Event date, time, location
- **Action**: Link to dashboard

## 🔧 Advanced Features

### Multiple Reminder Times
You can set up multiple cron jobs for different reminder intervals:

```json
{
  "crons": [
    {
      "path": "/api/cron/daily-reminders",
      "schedule": "0 9 * * *"
    },
    {
      "path": "/api/cron/hourly-reminders", 
      "schedule": "0 * * * *"
    }
  ]
}
```

### Custom Reminder Logic
Modify the cron endpoint to:
- Send reminders at different intervals (1 week, 3 days, 1 day, 1 hour)
- Include weather information for outdoor events
- Send different messages based on event type
- Include personalized content based on user preferences

## 📊 Monitoring

### Check Cron Logs
- **Vercel**: Check function logs in Vercel dashboard
- **GitHub Actions**: View workflow run logs
- **External services**: Check service dashboards

### Success Indicators
- No error responses from the endpoint
- Users receiving reminder notifications
- Database logs showing notification creation
- User engagement with reminders

## 🎉 Benefits

### For Users
- **Never miss events** with timely reminders
- **Stay informed** about event changes
- **Better event attendance** with advance notice
- **Professional communication** experience

### For Admins
- **Automated user engagement** without manual work
- **Improved attendance rates** through reminders
- **Reduced no-shows** with advance notifications
- **Professional event management** capabilities

### For the Platform
- **Higher user engagement** with automated communication
- **Better event success rates** through reminders
- **Reduced support requests** about missed events
- **Professional platform reputation**

## 🚀 Ready to Deploy!

Once you set up any of the cron options above, your Eventics platform will automatically:
- ✅ **Send daily event reminders** to registered users
- ✅ **Notify about event changes** when admins update events
- ✅ **Confirm attendance** when QR codes are scanned
- ✅ **Alert about certificates** when they're ready

**Choose your preferred cron setup method and activate automated event reminders!** ⏰✨