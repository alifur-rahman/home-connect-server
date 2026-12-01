<div align="center">

# HomeConnect · API

### The engine behind a modern real-estate, rental, and smart-home platform.

REST API for properties, bookings, payments, maintenance, messaging, and analytics.

[![Live Site](https://img.shields.io/badge/Visit_the_live_site-0f9d58?style=flat-square&logo=vercel&logoColor=white)](https://homeconnecteub.vercel.app/)
[![Backend](https://img.shields.io/badge/Backend_repository-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/alifur-rahman/home-connect-server)
[![Frontend](https://img.shields.io/badge/Frontend_repository-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/alifur-rahman/home-connect)
[![Author](https://img.shields.io/badge/Author-alifur--rahman-1f6feb?style=flat-square&logo=github&logoColor=white)](https://github.com/alifur-rahman)

**[Live App](https://homeconnecteub.vercel.app/)** &nbsp;·&nbsp; **[Server Repo](https://github.com/alifur-rahman/home-connect-server)** &nbsp;·&nbsp; **[Client Repo](https://github.com/alifur-rahman/home-connect)** &nbsp;·&nbsp; **[Author](https://github.com/alifur-rahman)**

</div>

---

> This service powers the **HomeConnect** platform: property discovery, rental bookings, home orders, escrow-style payments, maintenance workflows, newsletters, blogs, and real-time chat. It is a modular Express + TypeScript API backed by MongoDB and designed to be secure, observable, and ready for production.

The frontend lives in the [home-connect](https://github.com/alifur-rahman/home-connect) repository and runs live at **[homeconnecteub.vercel.app](https://homeconnecteub.vercel.app/)**.

---

## Inside the API

**Identity & access**
- JWT access + refresh tokens, HTTP-only cookies, role-based access for users, owners, and admins.
- Email verification and password-reset flows, Firebase admin support.

**Property lifecycle**
- Property listings with media uploads, status controls, featured items, and public filters.
- Tours, bookings, tenant applications, and screening.

**Money**
- Stripe payments, webhooks, subscriptions, payment methods, and financial reporting.
- Orders for buying homes, expenses, and dashboard analytics.

**Operations**
- Maintenance requests, support tickets, contact and inquiry handling.
- Blog and content management, polls, settings, newsletter, and notifications.

**Real time & intelligence**
- Socket.IO chat with presence and typing updates.
- Google Gemini-powered AI endpoints.
- Scheduled jobs via `node-cron`.

All modules are organised independently under `src/models/`, each with its own routes, controller, service, model, and validation.

---

## Tech stack

**Runtime & language:** Node.js 18+, TypeScript, Express 4
**Data:** MongoDB, Mongoose
**Validation:** Zod
**Auth & security:** JWT, bcrypt, Helmet, CORS, rate limiting
**Files & email:** Cloudinary, Multer, Nodemailer / Resend
**Payments:** Stripe
**Realtime:** Socket.IO
**AI:** Google Generative AI (Gemini)
**Tooling:** tsx, tsup, ESLint, Prettier, Husky, PM2, Winston, Swagger

---

## Project layout

```text
homeconnect-backend/
├── src/
│   ├── app.ts                Express app and middleware stack
│   ├── index.ts              Server bootstrap and Socket.IO setup
│   ├── routes/               Aggregated API routes
│   ├── models/               Feature modules
│   │   ├── auth/  user/  admin/
│   │   ├── property/  booking/  order-home/  tour/
│   │   ├── payment/  subscription/  financial/  expense/
│   │   ├── maintenance/  support/  chat/  notification/
│   │   ├── blog/  content/  poll/  settings/
│   │   ├── contact/  inquiry/  newsletter/  upload/
│   │   ├── dashboard/  ai/
│   │   └── ...
│   ├── shared/               Config, middleware, utils, types
│   ├── jobs/                 Scheduled tasks
│   ├── scripts/              Seed scripts
│   └── socket/               Realtime channels
├── package.json
└── tsconfig.json
```

---

## Run it locally

**Requirements:** Node.js 18+, MongoDB (local or Atlas), and npm.

```bash
git clone https://github.com/alifur-rahman/home-connect-server.git
cd home-connect-server
npm install
```

Create a `.env` file in the project root:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/homeconnect

JWT_SECRET=your_access_secret
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your_refresh_secret
JWT_REFRESH_EXPIRES_IN=30d

FRONTEND_URL=http://localhost:3000
CLIENT_URL=http://localhost:3000
API_BASE_URL=http://localhost:5000

STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PUBLISHABLE_KEY=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=

GEMINI_API_KEY=

FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

Start the development server:

```bash
npm run dev
```

The API starts on **http://localhost:5000**. Health check: `GET /health`. Swagger UI: **http://localhost:5000/api-docs**.

### Useful scripts

```bash
npm run dev            # Development with hot reload
npm run build          # Bundle with tsup
npm run start          # Run the production build
npm run lint:fix       # Lint and fix
npm run prettier:fix   # Format the codebase
npm run seed:all       # Seed users, admins, properties, blogs
```

---

## Author

**Alifur Rahman**

- GitHub: [https://github.com/alifur-rahman](https://github.com/alifur-rahman)
- Backend: [https://github.com/alifur-rahman/home-connect-server](https://github.com/alifur-rahman/home-connect-server)
- Frontend: [https://github.com/alifur-rahman/home-connect](https://github.com/alifur-rahman/home-connect)
- Live project: [https://homeconnecteub.vercel.app/](https://homeconnecteub.vercel.app/)

---

<div align="center">

If HomeConnect is useful to you, a star on the repository is always appreciated.

</div>
# home-connect-server
