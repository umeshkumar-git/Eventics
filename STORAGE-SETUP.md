# Supabase Storage Setup for Event Posters

## Quick Fix: Add Storage Policy via Dashboard

Since the code now passes the authenticated user's token, you just need to add ONE simple policy:

### Steps:

1. **Go to Supabase Dashboard** → **Storage** → **event-posters** bucket

2. **Click "Policies" tab**

3. **Click "New Policy"**

4. **Select "For full customization"**

5. **Fill in the form**:
   - **Policy name**: `Allow authenticated users all operations`
   - **Allowed operation**: Check **ALL** (or at minimum: INSERT, SELECT, UPDATE, DELETE)
   - **Target roles**: Select **authenticated**
   - **Policy definition (USING)**: Enter `true` or `bucket_id = 'event-posters'`
   - **WITH CHECK expression**: Enter `true` or `bucket_id = 'event-posters'`

6. **Click "Review"** then **"Save policy"**

### Alternative: Use Policy Template

1. In Policies tab, click **"New policy"**
2. Select **"Enable access to all users"** template
3. Modify to only allow **authenticated** users
4. Save

### Verify:

After adding the policy, test with the **"Debug Poster Upload"** button on your test page.

## What Changed in the Code:

The storage service now accepts an `authenticatedClient` parameter that includes the user's authentication token. This allows Supabase to verify the user's identity and apply the correct RLS policies.

Before: Used anonymous client (no user context)
After: Uses authenticated client (has user token)

## Troubleshooting:

If still getting RLS errors:
1. Check that the bucket name is exactly `event-posters`
2. Verify the policy is enabled (toggle should be green)
3. Make sure you're logged in as admin when testing
4. Check browser console for detailed error messages
