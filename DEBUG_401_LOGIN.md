# Debugging 401 Login Error on Vercel

## Step-by-Step Debugging Guide

### Step 1: Check if User Exists in Production Database

I've added a debug endpoint to check if your user exists. Test it:

```bash
# Replace with your actual admin email
curl "https://hceub.vercel.app/api/debug/check-user?email=admin@homeconnect.com"
```

**Expected Results:**
- ✅ `userExists: true` → User exists, check password
- ❌ `userExists: false` → **User doesn't exist - THIS IS LIKELY THE PROBLEM**

### Step 2: Check Vercel Function Logs

1. Go to Vercel Dashboard → Your Project → Deployments
2. Click on the latest deployment
3. Click "View Function Logs"
4. Try logging in again
5. Look for these log messages:

```
🔐 Login attempt for email: admin@homeconnect.com
❌ User not found for email: admin@homeconnect.com
```

OR

```
✅ User found: { id: ..., email: ..., role: ..., isActive: true }
🔑 Comparing password...
❌ Password invalid for user: admin@homeconnect.com
```

### Step 3: Verify Environment Variables on Vercel

Go to Vercel Dashboard → Settings → Environment Variables

**Required Variables:**
```
NODE_ENV=production
MONGO_URI=your_production_mongodb_connection_string
JWT_SECRET=your_jwt_secret (MUST match local!)
JWT_REFRESH_SECRET=your_refresh_secret (MUST match local!)
FRONTEND_URL=https://your-frontend.vercel.app
```

**⚠️ CRITICAL:** 
- `JWT_SECRET` and `JWT_REFRESH_SECRET` **MUST** be the same as your local `.env` file
- If they're different, tokens won't work across environments

### Step 4: Seed Admin User in Production Database

If the debug endpoint shows `userExists: false`, you need to create the admin user in production.

#### Option A: Update seedAdmin.ts and Run Locally

1. Update `src/scripts/seedAdmin.ts`:
```typescript
const MONGO_URI = process.env.MONGO_URI || "your_production_mongodb_uri";
```

2. Set production MONGO_URI in your local `.env`:
```env
MONGO_URI=your_production_mongodb_uri
```

3. Run seed script:
```bash
npm run seed:admin
```

#### Option B: Create User via MongoDB Atlas UI

1. Go to MongoDB Atlas → Your Cluster → Collections
2. Find your database → `users` collection
3. Click "Insert Document"
4. Create user with:
```json
{
  "name": "Super Admin",
  "email": "admin@homeconnect.com",
  "password": "supersecretpassword",  // Will be hashed automatically
  "role": "admin",
  "isEmailVerified": true,
  "isActive": true
}
```

**⚠️ IMPORTANT:** The password will be hashed by the User model's pre-save hook. Make sure the password field is plain text when inserting.

#### Option C: Use Registration API (if it allows admin role)

```bash
curl -X POST https://hceub.vercel.app/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Super Admin",
    "email": "admin@homeconnect.com",
    "password": "supersecretpassword",
    "role": "admin"
  }'
```

### Step 5: Test Login Directly

After creating the user, test login:

```bash
curl -X POST https://hceub.vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@homeconnect.com",
    "password": "supersecretpassword"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "status": "success",
  "statusCode": 200,
  "message": "Login successful",
  "data": {
    "user": { ... },
    "token": "eyJhbGc...",
    "expiresIn": "7d"
  }
}
```

### Step 6: Check Database Connection

If you're still getting errors, check if MongoDB is connecting:

```bash
curl "https://hceub.vercel.app/health"
```

Should return:
```json
{
  "status": "OK",
  "timestamp": "...",
  "environment": "production"
}
```

## Common Issues & Solutions

### Issue 1: User Not Found (Most Common)
**Symptom:** Debug endpoint shows `userExists: false`
**Solution:** Seed admin user in production database (Step 4)

### Issue 2: Password Invalid
**Symptom:** Debug endpoint shows `userExists: true` but login fails
**Solution:** 
- Check if password was double-hashed during creation
- Recreate user with plain text password (model will hash it)
- Verify password in MongoDB (should be hashed, not plain text)

### Issue 3: Database Connection Failed
**Symptom:** Debug endpoint shows `dbConnected: false`
**Solution:**
- Check `MONGO_URI` in Vercel environment variables
- Verify MongoDB Atlas IP whitelist (should allow all IPs: `0.0.0.0/0`)
- Check MongoDB Atlas connection string format

### Issue 4: Environment Variables Missing
**Symptom:** Different behavior between local and production
**Solution:**
- Verify all required env vars are set in Vercel
- Ensure `JWT_SECRET` matches local `.env`
- Redeploy after setting env vars

## After Fixing

Once login works, **REMOVE the debug endpoint** for security:

1. Remove `/api/debug/check-user` from `src/app.ts`
2. Remove console.log statements from `src/models/auth/auth.services.ts` (or keep minimal logging)
3. Redeploy

## Quick Checklist

- [ ] Checked debug endpoint: `curl "https://hceub.vercel.app/api/debug/check-user?email=admin@homeconnect.com"`
- [ ] Verified user exists in production database
- [ ] Checked Vercel environment variables (MONGO_URI, JWT_SECRET, etc.)
- [ ] Viewed Vercel function logs during login attempt
- [ ] Seeded admin user in production if missing
- [ ] Tested login with curl command
- [ ] Verified database connection

## Need More Help?

If still getting 401 after following all steps:
1. Share the output of the debug endpoint
2. Share relevant Vercel function logs
3. Verify MongoDB Atlas connection is working
4. Check if rate limiting is blocking requests

