# Vercel Deployment - 401 Login Error Fix

## Problem
Getting 401 Unauthorized error on Vercel but works locally.

## Root Causes & Solutions

### 1. **Environment Variables Missing on Vercel** ⚠️ MOST COMMON

**Problem:** JWT secrets or database URI not configured on Vercel.

**Solution:**
1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables
2. Add these **REQUIRED** variables:

```env
NODE_ENV=production
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
JWT_REFRESH_SECRET=your_jwt_refresh_secret
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d
FRONTEND_URL=https://your-frontend-domain.vercel.app
```

**Important:** 
- Use the **SAME** JWT_SECRET and JWT_REFRESH_SECRET as your local `.env`
- If secrets differ, tokens generated locally won't work on Vercel and vice versa

### 2. **User Doesn't Exist in Production Database** ⚠️ VERY COMMON

**Problem:** Admin user was only seeded locally, not in production MongoDB.

**Solution:**
Run the seed script against your production database:

```bash
# Option 1: Update seedAdmin.ts to use production MONGO_URI
# Then run:
npm run seed:admin

# Option 2: Connect to production MongoDB and create user manually
# Or use MongoDB Compass/Atlas UI
```

**Quick Fix - Create Admin via API:**
```bash
# Register admin user via API (if registration allows admin role)
curl -X POST https://hceub.vercel.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Super Admin",
    "email": "admin@homeconnect.com",
    "password": "your_password",
    "role": "admin"
  }'
```

### 3. **Cookie SameSite=Strict Issue** (Less Likely for Login)

**Problem:** `SameSite=Strict` cookies block cross-site requests.

**Current Config:** `src/shared/config/cookie.config.ts`
```typescript
sameSite: isProduction ? "strict" : "lax",
```

**Solution:** Change to `"none"` for cross-domain setups:

```typescript
// Update cookie.config.ts
export const REFRESH_TOKEN_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: isProduction, // Must be true when sameSite is "none"
  sameSite: isProduction ? "none" : "lax", // Changed from "strict"
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};
```

**Note:** If frontend and backend are on different domains, you MUST:
- Set `sameSite: "none"`
- Set `secure: true` (HTTPS only)
- Configure CORS to allow credentials

### 4. **CORS Configuration** (If cookies are involved)

**Current CORS:** `src/shared/middleware/security.middleware.ts`
```typescript
credentials: false, // ❌ This blocks cookies!
```

**Solution:** If using cookies across domains:
```typescript
const corsOptions = {
  origin: process.env.FRONTEND_URL || "https://your-frontend.vercel.app",
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", ...],
  credentials: true, // ✅ Allow cookies
};
```

### 5. **Database Connection Timeout**

**Problem:** Vercel serverless functions have cold starts, MongoDB connection might timeout.

**Solution:** Already handled in `src/shared/middleware/dbConnection.middleware.ts` - ensure it's working.

## Debugging Steps

### Step 1: Check Vercel Logs
```bash
# In Vercel Dashboard → Deployments → Click on latest deployment → View Function Logs
# Look for:
# - "MongoDB Connected Successfully" ✅
# - "Invalid email or password" ❌
# - Connection errors ❌
```

### Step 2: Test API Directly
```bash
# Test login endpoint
curl -X POST https://hceub.vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@homeconnect.com",
    "password": "your_password"
  }'
```

### Step 3: Verify Environment Variables
```bash
# Add a test endpoint to check env vars (remove after debugging!)
app.get("/api/debug/env", (req, res) => {
  res.json({
    hasMongoUri: !!process.env.MONGO_URI,
    hasJwtSecret: !!process.env.JWT_SECRET,
    nodeEnv: process.env.NODE_ENV,
    // Don't expose actual secrets!
  });
});
```

## Most Likely Fix (Do This First!)

1. **Set Environment Variables on Vercel:**
   - `NODE_ENV=production`
   - `MONGO_URI=your_production_mongodb_uri`
   - `JWT_SECRET=your_local_jwt_secret` (use same as local!)
   - `JWT_REFRESH_SECRET=your_local_refresh_secret` (use same as local!)

2. **Seed Admin User in Production:**
   ```bash
   # Update seedAdmin.ts MONGO_URI to production
   # Or manually create user in MongoDB Atlas
   ```

3. **Redeploy on Vercel** after setting env vars

## Quick Test

After fixing, test with:
```bash
curl -X POST https://hceub.vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@homeconnect.com","password":"supersecretpassword"}'
```

Expected: `200 OK` with token
If still `401`: Check Vercel logs for exact error message.

