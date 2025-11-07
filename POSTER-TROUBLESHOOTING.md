# Poster Display Troubleshooting Guide

## What I Fixed:

### 1. Next.js Image Configuration
- Added Supabase storage domain to `next.config.ts`
- Allows Next.js Image component to load external images

### 2. Database Updates
- Fixed poster upload endpoint to use authenticated Supabase client
- Ensures poster_url and poster_path are saved correctly

### 3. Debug Features Added
- Added visual debug overlay showing poster URLs on dashboard
- Added "No poster" placeholder for events without posters
- Added error logging for image load failures

## How to Test:

### Step 1: Check if Posters Are in Database
1. Go to `/test-auth` page
2. Click **"Check Event Posters"** button
3. Look at the response - it will show:
   - How many events have posters
   - The poster URLs for each event
   - Whether URLs are valid (start with https://)

### Step 2: Check Dashboard Display
1. Go to `/dashboard` page
2. Look at event cards:
   - **If you see "No poster"**: The event doesn't have a poster_url in database
   - **If you see a URL overlay**: The poster_url exists but image isn't loading
   - **If you see the image**: Everything is working!

### Step 3: Upload a New Poster
1. Go to `/admin` page
2. Click the image icon on an event
3. Upload a poster
4. Check if it appears on the dashboard

## Common Issues:

### Issue: "No poster" shows on all events
**Solution**: Events don't have posters uploaded yet. Upload posters via admin page.

### Issue: URL shows but image doesn't load
**Possible causes**:
1. **Next.js config not applied**: Restart dev server
2. **Storage bucket not public**: Check Supabase storage settings
3. **Invalid URL**: Check the URL format in database

### Issue: Upload succeeds but poster doesn't save
**Solution**: Check browser console for errors. May be RLS policy issue on events table.

## Verification Checklist:

- [ ] Restart dev server after next.config.ts changes
- [ ] Storage bucket `event-posters` exists and is public
- [ ] Storage RLS policies allow authenticated users to upload
- [ ] Events table RLS policies allow updates
- [ ] Poster URLs in database start with `https://`
- [ ] Poster URLs contain `.supabase.co`

## Quick Test:

Run this in your browser console on the dashboard page:
```javascript
// Check if events have poster URLs
console.log('Events with posters:', 
  document.querySelectorAll('[alt*="poster"]').length
);
```

## Need More Help?

Check the browser console (F12) for:
- Image load errors
- Network errors
- CORS errors
- Next.js Image optimization errors
