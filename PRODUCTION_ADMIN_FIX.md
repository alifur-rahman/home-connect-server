# Production Admin User Fix

## 🔍 Problem

- ✅ Local database-এ admin create হয়েছে
- ✅ Local-এ login কাজ করছে
- ❌ Production (Vercel)-এ login fail করছে - "Invalid email or password"

**কারণ:** Admin user local database-এ আছে, production database-এ নেই!

## ✅ Solution: Production Database-এ Admin Create করুন

### Method 1: Seed Script with Production MONGO_URI (🏆 The Only Recommended Way)

সবচেয়ে নিরাপদ এবং সঠিক পদ্ধতি হলো আপনার local machine থেকে production database-এ connect করে seed script চালানো।

1. **`.env` file-এ production MONGO_URI set করুন:**

   ```env
   # Temporary for Seeding
   MONGO_URI=your_production_mongodb_connection_string
   ```

   > ⚠️ **SECURITY WARNING:** Production Connection String কখনো GitHub-এ commit করবেন না। Seeding শেষ হলে `.env` থেকে এটি মুছে ফেলুন বা revert করুন।

2. **Seed script run করুন:**

   ```bash
   npm run seed:admin
   ```

3. **Verify করুন:**
   - Script success message দেখাবে
   - MongoDB Atlas-এ check করুন - admin user আছে কিনা

### Method 2: MongoDB Atlas UI থেকে Manual Create (❌ NOT Recommended)

এই পদ্ধতি ব্যবহার না করাই ভালো। **কেন?**

- Atlas UI-তে direct data insert করলে Mongoose-এর `pre('save')` hook কাজ করে না।
- ফলে Password **Hash** হয় না এবং Plain Text হিসেবে save হয়।
- Plain Text password দিয়ে Login কাজ করবে না (Backend `bcrypt.compare` ব্যবহার করে)।

**যদি একান্তই এটি ব্যবহার করতে হয়:**
আপনাকে ম্যানুয়ালি password hash generate করে তারপর insert করতে হবে।

1. Password hash করুন (e.g., using an online bcrypt generator tool).
2. Hashed string-টি JSON-এ বসান:

   ```json
   {
     "name": "Super Admin",
     "email": "admin@homeconnect.com",
     "password": "$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquii.V3...",
     "role": "admin",
     "isEmailVerified": true,
     "isActive": true
   }
   ```

### Method 3: Registration API ব্যবহার করুন (⚠️ Security Risk)

এটি দ্রুত কাজ করে কিন্তু প্রোডাকশনের জন্য ঝুঁকিপূর্ণ হতে পারে।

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

> 🛑 **SECURITY WARNING:** নিশ্চিত করুন যে আপনার Backend Code প্রোডাকশনে পাবলিকলি `role: "admin"` সেট করা allow করছে না। যদি এটি allow করে, তবে যে কেউ নিজেকে Admin বানিয়ে ফেলতে পারবে! Seeding-এর পর এই feature-টি code থেকে disable করে দেওয়া উচিত।

## 🎯 Step-by-Step: Production Database-এ Admin Create (Method 1 Details)

### Step 1: Production MONGO_URI খুঁজে বের করুন

**Vercel Dashboard থেকে:**

1. Vercel Dashboard → Your Project → Settings → Environment Variables
2. `MONGO_URI` value copy করুন (Decrypted value দেখুন)

### Step 2: Local .env Update করুন

আপনার local `.env` ফাইলে temporary ভাবে production URI বসান:

```env
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/homeconnect?retryWrites=true&w=majority
```

### Step 3: Run Seed Script

```bash
npm run seed:admin
```

**Expected Output:**

```
🔌 Connecting to MongoDB...
✅ MongoDB Connected
👤 Creating super admin user...
✅ Super Admin created successfully!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📧 Email: admin@homeconnect.com
🔑 Password: supersecretpassword
👤 Role: admin
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

### Step 4: Cleanup

কাজ শেষ হলে `.env` ফাইলটি আগের অবস্থায় ফিরিয়ে আনুন (Local URI দিয়ে), যাতে ভুলে production DB-তে developement data না চলে যায়।

## 🔍 Verify Production Database

**MongoDB Atlas-এ check করুন:**

1. MongoDB Atlas → Your Cluster → Collections
2. `users` collection খুলুন
3. `admin@homeconnect.com` email দিয়ে search করুন
4. Password field-টি check করুন - এটি একটি **Long Hash String** হতে হবে, plain text নয়।

## 🚀 Quick Checklist

- [ ] Production MONGO_URI `.env`-এ set করেছেন
- [ ] `npm run seed:admin` run করেছেন
- [ ] Success message দেখেছেন
- [ ] MongoDB Atlas-এ Password Hash verify করেছেন
- [ ] Production-এ Login test করেছেন
- [ ] `.env` ফাইল revert করেছেন (Local DB-তে ফেরত)
