# 🔧 API 404 Error Troubleshooting Guide

## 🎯 Issue: QR Scanner Shows "QR scanning service not available (404)"

### ✅ **Confirmed Working**
- ✅ API routes exist in correct locations (`src/app/api/scan-qr/route.ts`)
- ✅ Build includes all API routes (verified in build output)
- ✅ Local development works correctly
- ✅ API endpoints respond properly in dev mode

### 🔍 **Root Cause: Deployment Issue**
The 404 error occurs when the API routes are not properly deployed or accessible in the production environment.

## 🛠️ **Troubleshooting Steps**

### **1. Use Built-in Diagnostic Tools**
The QR scanner now includes diagnostic buttons:

1. **Test API Button**: Click to check API connectivity
2. **Debug Info Button**: Logs current scanner state
3. **Health Check**: Tests `/api/health` endpoint

### **2. Check Browser Console**
Open browser developer tools and look for:
```
GET /api/scan-qr status: 404
POST /api/scan-qr status: 404
```

### **3. Manual API Testing**
Test the endpoints directly in browser:
- Visit: `https://your-domain.com/api/health`
- Should return: `{"status":"ok","timestamp":"..."}`
- If 404: API routes not deployed

### **4. Common Deployment Issues**

#### **Vercel Deployment**
- **Issue**: API routes not included in deployment
- **Solution**: Ensure `src/app/api/` structure is correct
- **Check**: Vercel function logs for errors

#### **Build Configuration**
- **Issue**: Next.js not recognizing API routes
- **Solution**: Verify `src/app/api/*/route.ts` structure
- **Check**: Build output shows `ƒ /api/scan-qr`

#### **Environment Variables**
- **Issue**: Missing Supabase credentials in production
- **Solution**: Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Check**: API returns 500 instead of 404

#### **Caching Issues**
- **Issue**: Old deployment cached
- **Solution**: Force redeploy or clear CDN cache
- **Check**: API returns old responses

## 🔧 **Immediate Fixes**

### **1. Force Redeploy**
```bash
# If using Vercel
vercel --prod --force

# If using other platforms
# Trigger a new deployment
```

### **2. Check Environment Variables**
Ensure these are set in production:
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### **3. Verify API Route Structure**
Ensure files exist:
```
src/app/api/scan-qr/route.ts
src/app/api/test-qr/route.ts
src/app/api/health/route.ts
```

### **4. Test with Health Endpoint**
Visit: `https://your-domain.com/api/health`
Expected response:
```json
{
  "status": "ok",
  "timestamp": "2025-11-04T16:00:00.000Z",
  "environment": "production",
  "deployment": {
    "vercel": true,
    "vercelUrl": "your-app.vercel.app",
    "vercelEnv": "production"
  }
}
```

## 🎯 **Platform-Specific Solutions**

### **Vercel**
1. Check deployment logs in Vercel dashboard
2. Verify API routes are listed in Functions tab
3. Test functions directly in Vercel dashboard
4. Check for build errors or timeouts

### **Netlify**
1. Ensure `netlify.toml` includes API routes
2. Check function deployment logs
3. Verify serverless function configuration

### **Other Platforms**
1. Ensure Next.js API routes are supported
2. Check platform-specific configuration
3. Verify build process includes API routes

## 🚨 **Emergency Workaround**

If API routes continue to fail, you can temporarily:

1. **Use Manual QR Input**: Paste QR data directly into the text field
2. **Check Database Directly**: Verify registrations exist in Supabase
3. **Use Alternative Tools**: Generate QR codes externally and validate manually

## 📊 **Diagnostic Information**

The QR scanner now provides detailed diagnostic information:

### **Console Logs**
```javascript
// API test results
GET /api/scan-qr status: 200 | 404 | 500
POST /api/scan-qr status: 200 | 404 | 500

// Health check results
Health check: {status: "ok", environment: "production"}

// Error details
API test failed: Error message with specific details
```

### **Error Messages**
- `404`: API route not found (deployment issue)
- `500`: API route exists but has internal error
- `Timeout`: API is slow or unresponsive
- `Network Error`: Connection issues

## 🎉 **Success Indicators**

When working correctly, you should see:
```
GET /api/scan-qr status: 200
Health check: {status: "ok"}
API is reachable! Check console for details.
```

## 📞 **Getting Help**

If issues persist:

1. **Check Build Logs**: Look for API route compilation errors
2. **Test Locally**: Verify `npm run dev` works
3. **Check Platform Status**: Verify deployment platform is operational
4. **Review Environment**: Ensure all required variables are set

The QR scanner includes comprehensive error messages and diagnostic tools to help identify and resolve deployment issues quickly.