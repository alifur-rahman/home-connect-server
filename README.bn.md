![HomeConnect Banner](https://via.placeholder.com/1200x300?text=HomeConnect)

# হোমকনেক্ট · Build ![Build](https://img.shields.io/badge/build-passing-brightgreen) · License ![License](https://img.shields.io/badge/license-MIT-blue) · Version ![Version](https://img.shields.io/badge/version-1.0.0-orange)

> লাইভ API: **https://hceub.vercel.app** · Swagger UI: **https://hceub.vercel.app/api-docs**

---

## 👋 পরিচিতি

অফলাইনে ভাড়া নেওয়া মানেই গুগল শিট, কাগজের রসিদ আর “স্ক্রিনশট পাঠান” কথোপকথন। **HomeConnect** সেই ঝামেলাকে ডিজিটাল করেছে: ভাড়া, বিক্রি, ভেরিফিকেশন, পেমেন্ট, সব কিছু এক প্ল্যাটফর্মে। Tenant, Landlord আর Admin তিন পক্ষেরই কণ্ঠস্বর আমরা কোডের মাধ্যমে ম্যানেজ করেছি।

---

## ✨ হাইলাইটস (Key Features)

- 🔐 **Secure Auth:** JWT, HTTP-only Refresh Token (Cookie ভিত্তিক), Role-based Access (Tenant / Landlord / Admin / Support)।
- 🛡️ **Trust & Security:** Admin Verification Badge, Soft Delete ট্রেইল, Helmet + Rate Limiter + Zod Validation।
- 💰 **Smart Payments:** Stripe + Escrow Flow → পেমেন্ট ৪৮ ঘণ্টা হোল্ড, তারপর অটো/ম্যানুয়াল রিলিজ, Dispute ও Cron Job সাপোর্ট।
- 🗳️ **Voting System:** Tenant দের upvote/downvote, ফলে কোয়ালিটি লিস্টিং সামনে আসে।
- ⚡ **Real-Time:** Socket.io Chat, Typing Indicator, Notification push — সব ইন-অ্যাপ সিগন্যালিং রেডি।

---

## 🛠 টেক স্ট্যাক

- **TypeScript**, **Node.js**, **Express.js**
- **MongoDB** + **Mongoose**
- **Zod** validation
- **Stripe** payment gateway
- **Cloudinary** + **Multer** আপলোড
- **Socket.io** real-time channel

---

## 📚 API ডকুমেন্টেশন

- Swagger UI: https://hceub.vercel.app/api-docs
- উদাহরণ এন্ডপয়েন্ট:
  - `GET /api/properties`
  - `POST /api/auth/login`
  - `PATCH /api/properties/:id/status`
  - `POST /api/votes/properties/:id/toggle`

---

## ⚙️ ইনস্টলেশন

```bash
git clone https://github.com/your-org/homeconnect-backend.git
cd homeconnect-backend
npm install
```

1. `.env.example` কপি করে `.env` বানান এবং নিচের কনফিগ পূরণ করুন:
   ```env
   PORT=5000
   MONGODB_URI=mongodb+srv://...
   JWT_ACCESS_SECRET=...
   JWT_REFRESH_SECRET=...
   STRIPE_SECRET_KEY=...
   CLOUDINARY_CLOUD_NAME=...
   CLOUDINARY_API_KEY=...
   CLOUDINARY_API_SECRET=...
   FRONTEND_URL=https://homeconnect.app
   ```
2. লোকাল ডেভ সার্ভার:
   ```bash
   npm run dev
   ```
3. প্রোডাকশন বিল্ড:
   ```bash
   npm run build
   npm run start
   ```

---

## 🗂 ফোল্ডার স্ট্রাকচার (src/)

```
src/
├── app.ts
├── index.ts
├── routes/
│   └── index.ts
├── models/
│   ├── admin/
│   ├── auth/
│   ├── booking/
│   ├── chat/
│   ├── notification/
│   ├── payment/
│   ├── property/
│   ├── upload/
│   └── vote/
├── shared/
│   ├── config/
│   ├── middleware/
│   └── utils/
└── socket/
    └── index.ts
```

---

## 🚀 ফিউচার প্ল্যান

- **Next.js Frontend Dashboard** — RTK Query, Map View, Booking Flow।
- **Landlord Analytics** — Rent Reminder, ডকুমেন্ট রিপোজিটরি।
- **Mobile App (React Native)** — Push Notification + Offline Sync।

---

এই প্রোজেক্টটা আমাদের ইউনিভার্সিটি-স্টাইল “সিকিউর রেন্টাল প্ল্যাটফর্ম” স্বপ্নের বাস্তব সংস্করণ। আপনার API key থাকলে Play করুন, না থাকলে Issue ওপেন করুন। 😄
