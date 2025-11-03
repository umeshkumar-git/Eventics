# Eventics - Quick Start Guide

Get up and running with all new features in 10 minutes!

## 🚀 Quick Setup (10 minutes)

### 1. Install Dependencies (1 min)
```bash
npm install
```
*All required packages are already in package.json*

### 2. Environment Variables (2 min)
Create `.env.local`:
```env
# Supabase (get from your Supabase dashboard)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Gmail SMTP (see setup below)
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_app_password

# App
NEXTAUTH_SECRET=any_random_string
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Gmail App Password (2 min)
1. Enable 2FA on Gmail
2. Go to Google Account → Security → App passwords
3. Generate password for "Mail"
4. Use this as `EMAIL_PASS`

### 4. Database Setup (3 min)
1. Open Supabase SQL Editor
2. Copy & paste `database-schema-production.sql`
3. Run the script
4. Create admin user:
```sql
UPDATE profiles SET role = 'admin' 
WHERE email = 'your-email@gmail.com';
```

### 5. Start Development (1 min)
```bash
npm run dev
```

### 6. Test Features (1 min)
- Visit `http://localhost:3000`
- Sign up with your email
- Go to `/admin` (you're now admin)
- Test QR scanner at `/admin/scanner`
- Create an event and view analytics

## ✅ What You Get

### 📱 Camera QR Scanner
- Real-time camera scanning
- Works on mobile & desktop
- Automatic QR detection
- Manual input fallback

### 📊 Rich Analytics
- Registration trends
- Attendance charts
- Capacity utilization
- Real-time metrics

### ⚡ Live Updates
- No page refresh needed
- Real-time registrations
- Live attendance updates
- Instant event changes

### 📧 Professional Emails
- Beautiful HTML templates
- QR codes in emails
- Event details included
- Certificate delivery

### 🔒 Enterprise Security
- Row Level Security enabled
- Admin role protection
- User data isolation
- Production-ready policies

## 🎯 Quick Test Checklist

- [ ] Sign up works
- [ ] Admin dashboard accessible
- [ ] Can create events
- [ ] QR scanner opens camera
- [ ] Analytics show charts
- [ ] Registration emails sent
- [ ] Real-time updates work

## 🆘 Need Help?

**Camera not working?** → Check HTTPS and permissions
**No emails?** → Verify Gmail app password
**Charts not showing?** → Check browser console
**RLS errors?** → Verify admin role set

See `FEATURE_SETUP_GUIDE.md` for detailed troubleshooting.

---

**🎉 You're ready to go! All features are now production-ready.**