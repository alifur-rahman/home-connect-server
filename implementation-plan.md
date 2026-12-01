# HomeConnect Implementation Roadmap

> **Project:** HomeConnect - Real Estate & Rent Management System  
> **Target Completion:** 5-6 Weeks  
> **Last Updated:** November 25, 2025

---

## 📋 Progress Legend

- `[ ]` - Not started
- `[x]` - Completed
- `[~]` - In progress / Partially done
- `[!]` - Blocked / Needs attention

---

## Phase 0: 🔴 Critical Bug Fixes (Day 1-2)

> **Priority:** URGENT - These issues block other features from working

### 0.1 Route Connection Fixes

- [x] Connect booking routes to main router ✅
  - File: `src/routes/index.ts`
  - Add: `import { bookingRoutes } from '../models/booking/booking.routes'`
  - Add: `router.use('/bookings', bookingRoutes)`

- [x] Connect payment routes to main router ✅
  - File: `src/routes/index.ts`
  - Add: `import { paymentRoutes } from '../models/payment/payment.routes'`
  - Add: `router.use('/payments', paymentRoutes)`

- [x] Connect upload routes to main router ✅
  - File: `src/routes/index.ts`
  - Add: `import { uploadRoutes } from '../models/upload/upload.routes'`
  - Add: `router.use('/upload', uploadRoutes)`

### 0.2 Syntax Error Fixes

- [x] Fix payment routes missing import ✅
  - File: `src/models/payment/payment.routes.ts`
  - Issue: Using `express.raw()` without importing `express`
  - Fix: Added `import express, { Router } from 'express'` at top

### 0.3 Verification

- [ ] Test all routes with Postman/ThunderClient
  - [ ] `POST /api/bookings` returns 200/201
  - [ ] `POST /api/payments/webhook` is accessible
  - [ ] `POST /api/upload/image` returns 200/201

---

## Phase 1: 🏗️ Core Backend & Database (Week 1)

> **Priority:** HIGH - Frontend depends on these APIs

### 1.1 Schema Updates

- [x] Update Property Schema for Verification ✅
  - File: `src/models/property/property.model.ts`
  - Added fields: `verificationStatus`, `verificationNotes`, `verificationDate`, `verifiedBy`, `documents`
  - Added voting fields: `upvoteCount`, `downvoteCount`, `score`

- [x] Update Property Interface ✅
  - File: `src/models/property/property.interface.ts`
  - Added TypeScript types for verification and voting fields

- [x] Create Payment Model (Rent Tracking) ✅
  - File: `src/models/payment/payment.model.ts`
  - Full escrow support with `isHeld`, `releaseDate`, `disputed` fields

- [x] Update User Schema for Soft Delete ✅
  - File: `src/models/user/user.models.ts`
  - Added `isDeleted`, `deletedAt` fields

- [ ] Update Booking Schema
  - File: `src/models/booking/booking.model.ts`
  - Add fields: leaseAgreement, rentDueDay, leaseStartDate, leaseEndDate

- [ ] Create Review/Rating Model (Optional for MVP)
  - File: `src/models/review/review.model.ts` (NEW)

### 1.2 Admin API Endpoints

- [x] Create Admin Routes File ✅
  - File: `src/models/admin/admin.routes.ts` (CREATED)
  - Connect to main router: `router.use('/admin', adminRoutes)`

- [x] Implement Property Verification Endpoint ✅
  - Route: `PATCH /api/admin/properties/:id/verify`
  - Role: Admin only
  - Body: `{ verificationStatus, verificationNotes }`
  - Logic: Update property, set verifiedBy to admin userId

- [x] Implement Get Pending Properties Endpoint ✅
  - Route: `GET /api/admin/properties/pending`
  - Role: Admin only
  - Returns: Properties where `verificationStatus in ['pending', 'under_review']`

- [x] Implement Admin Stats Endpoint ✅ (BONUS)
  - Route: `GET /api/admin/stats`
  - Returns: Property counts by verification status

- [x] Implement Document Management Endpoints ✅ (BONUS)
  - Route: `POST /api/admin/properties/:id/documents` - Add document
  - Route: `DELETE /api/admin/properties/:id/documents` - Remove document

- [x] Implement User Management Endpoints ✅
  - Route: `GET /api/admin/users` - List all users with filters
  - Route: `GET /api/admin/users/stats` - User statistics
  - Route: `GET /api/admin/users/:id` - Get user details
  - Route: `PATCH /api/admin/users/:id/status` - Activate/deactivate user
  - Route: `DELETE /api/admin/users/:id` - Delete user (soft delete)
  - Route: `PATCH /api/admin/users/:id/restore` - Restore deleted user

### 1.3 Payment API Endpoints ✅

- [x] Update Payment Routes ✅
  - File: `src/models/payment/payment.routes.ts`

- [x] Implement Rent Payment Endpoint ✅
  - Route: `POST /api/payments/rent`
  - Body: `{ bookingId, amount, rentMonth, method?, notes? }`
  - Logic: Create rent payment record with late fee calculation

- [x] Create Stripe Payment Session ✅
  - Route: `POST /api/payments/rent/:id/pay`
  - Logic: Create Stripe checkout session for rent payment

- [x] Implement Payment History Endpoint ✅
  - Route: `GET /api/payments/history`
  - Query: `?type=rent&status=paid&page=1&limit=10`
  - Returns: Paginated payment records

- [x] Implement Upcoming Payments Endpoint ✅
  - Route: `GET /api/payments/upcoming`
  - Query: `?days=30`
  - Returns: Payments due in next N days

- [x] Implement Landlord Earnings Endpoint ✅
  - Route: `GET /api/payments/earnings`
  - Role: Landlord only
  - Returns: Total earnings, pending payments, payment breakdown

- [x] Implement Payment Summary Endpoint ✅ (BONUS)
  - Route: `GET /api/payments/summary`
  - Returns: Total paid, pending, overdue, on-time/late counts

- [x] Implement Cancel Payment Endpoint ✅ (BONUS)
  - Route: `PATCH /api/payments/:id/cancel`
  - Logic: Cancel pending payments

**Files Created:**

- `src/models/payment/payment.model.ts` - Payment schema
- `src/models/payment/payment.interface.ts` - Type definitions
- `src/models/payment/payment.service.ts` - Business logic
- `src/models/payment/payment.validation.ts` - Zod schemas

### 1.4 Property Status Logic

- [ ] Add availability check before booking
  - File: `src/models/booking/booking.service.ts`
  - In `createBooking()`: Check `property.status === 'available'`

- [x] Implement "Mark as Rented/Sold" endpoint ✅
  - Route: `PATCH /api/properties/:id/status`
  - Body: `{ status: 'rented' | 'sold' | 'available' }`
  - Role: Owner or Admin only

- [x] Hide unverified properties from public listing ✅
  - File: `src/models/property/property.service.ts`
  - In `getProperties()`: Added visibility filter based on user role
  - Public/Tenants/Landlords: Only see `status='available'` AND `verificationStatus='approved'`
  - Admins: Can see ALL properties

### 1.5 API Testing

- [ ] Create Postman/Thunder Client collection
- [ ] Test all new endpoints
- [ ] Document API responses

---

## Phase 2: 🏠 Landlord Features (Week 2)

> **Priority:** HIGH - Supply side of the marketplace

### 2.1 Backend Enhancements

- [ ] Add property document upload endpoint
  - Route: `POST /api/properties/:id/documents`
  - Body: FormData with document files
  - Stores in Cloudinary, saves URLs to property.documents[]

- [ ] Implement property statistics endpoint
  - Route: `GET /api/properties/:id/stats`
  - Returns: views, likes, inquiries, booking requests

- [ ] Add tenant management for landlords
  - Route: `GET /api/landlord/tenants`
  - Returns: All current tenants across landlord's properties

### 2.2 Frontend - Property Management

- [ ] Enhance Add Property Form
  - File: `homeconnect-frontend/src/app/dashboard/add-property/`
  - Add document upload section (ownership proof, ID)
  - Add step indicator for multi-step form
  - Add preview before submission

- [ ] Create Edit Property Page
  - File: `homeconnect-frontend/src/app/dashboard/properties/[id]/edit/page.tsx` (NEW)
  - Pre-fill form with existing property data
  - Allow image additions/removals
  - Update status dropdown

- [ ] Enhance My Properties Dashboard
  - File: `homeconnect-frontend/src/app/dashboard/properties/page.tsx`
  - Add status filter (All, Available, Rented, Pending Verification)
  - Add bulk actions (Delete selected, Mark as unavailable)
  - Show verification status badge

- [ ] Create Property Status Toggle
  - Add quick toggle for "Mark as Rented" / "Mark as Available"
  - Confirmation modal before status change

### 2.3 Frontend - Rent Collection

- [ ] Create Rent Collection Dashboard
  - File: `homeconnect-frontend/src/app/dashboard/rent/page.tsx` (NEW)
  - Table: Property, Tenant, Amount, Due Date, Status
  - Filter by: All, Pending, Paid, Overdue
  - Monthly summary chart

- [ ] Create Payment Details Modal
  - View individual payment details
  - Mark as received (for cash payments)
  - Send payment reminder

---

## Phase 3: 🔑 Tenant Features (Week 3)

> **Priority:** HIGH - Demand side of the marketplace

### 3.1 Backend Enhancements

- [ ] Create booking availability check
  - Route: `GET /api/bookings/availability/:propertyId`
  - Query: `?checkIn=2025-01-01&checkOut=2025-06-01`
  - Returns: `{ available: boolean, conflictingBookings?: [] }`

- [ ] Add saved/favorite properties endpoints
  - Route: `POST /api/properties/:id/save` - Save property
  - Route: `DELETE /api/properties/:id/save` - Unsave property
  - Route: `GET /api/users/saved-properties` - Get user's saved properties

- [ ] Implement tenant payment history
  - Route: `GET /api/tenant/payments`
  - Returns: All payments made by current tenant

### 3.2 Frontend - Property Discovery

- [ ] Enhance Map View with Real API Data
  - File: `homeconnect-frontend/src/app/map/page.tsx`
  - [x] Already fetches from API ✓
  - [ ] Add cluster markers for dense areas
  - [ ] Add "Search this area" button
  - [ ] Add property type filter overlay

- [ ] Enhance Property Details Page
  - File: `homeconnect-frontend/src/app/(main)/properties/[id]/page.tsx`
  - [ ] Add "Book Now" / "Schedule Visit" button
  - [ ] Add "Save Property" heart icon
  - [ ] Add "Contact Landlord" button
  - [ ] Add similar properties section
  - [ ] Add neighborhood info section

- [ ] Create Booking Flow
  - File: `homeconnect-frontend/src/app/booking/[propertyId]/page.tsx` (NEW)
  - Step 1: Select dates (check-in, check-out)
  - Step 2: Review pricing breakdown
  - Step 3: Stripe checkout
  - Step 4: Confirmation page

### 3.3 Frontend - Tenant Dashboard

- [ ] Create My Bookings Page
  - File: `homeconnect-frontend/src/app/dashboard/bookings/page.tsx` (NEW)
  - List: Current booking, Past bookings, Pending bookings
  - Actions: View details, Cancel booking, Contact landlord

- [ ] Create Payment Page
  - File: `homeconnect-frontend/src/app/dashboard/payments/page.tsx` (NEW)
  - Current due: Amount, Due date, Pay now button
  - Payment history table
  - Download receipt/invoice

- [ ] Create Saved Properties Page
  - File: `homeconnect-frontend/src/app/dashboard/favorites/page.tsx`
  - [~] Page exists but needs API integration
  - [ ] Connect to saved properties API
  - [ ] Add remove from saved functionality

### 3.4 Stripe Integration

- [ ] Enable Stripe SDK in Frontend
  - File: `homeconnect-frontend/src/lib/stripe.ts`
  - Uncomment and configure `loadStripe()`
  - Install: `npm install @stripe/stripe-js @stripe/react-stripe-js`

- [ ] Create Stripe Checkout Component
  - File: `homeconnect-frontend/src/components/payment/StripeCheckout.tsx` (NEW)
  - Wrap with `<Elements>` provider
  - Handle success/failure redirects

- [ ] Create Payment Success Page
  - File: `homeconnect-frontend/src/app/payment/success/page.tsx` (NEW)
  - Show confirmation
  - Clear cart/booking state

---

## Phase 4: 👨‍💼 Admin & Security (Week 4)

> **Priority:** MEDIUM - Control and governance

### 4.1 Backend Security

- [x] Add rate limiting ✅
  - Installed: `express-rate-limit`
  - Auth routes: 5 requests per 15 minutes
  - API routes: 100 requests per 15 minutes
  - File: `src/shared/middleware/rateLimiter.middleware.ts`

- [x] Add Helmet security headers ✅
  - Already configured in `app.ts`
  - CSP, XSS protection, etc.

- [ ] Add request logging
  - File: `src/shared/middleware/requestLogger.middleware.ts` (NEW)
  - Log: IP, method, path, status, response time

- [ ] Add input sanitization
  - Install: `npm install express-mongo-sanitize xss-clean`
  - Apply globally in app.ts

- [x] Implement soft delete for users ✅
  - Added `isDeleted: Boolean` and `deletedAt: Date` fields to User model
  - Users are never physically deleted, preserving audit trail

### 4.2 Frontend - Admin Dashboard

- [ ] Create Admin Layout
  - File: `homeconnect-frontend/src/app/admin/layout.tsx` (NEW)
  - Sidebar with: Dashboard, Properties, Users, Payments, Settings
  - Protect with admin role check

- [ ] Create Admin Dashboard Overview
  - File: `homeconnect-frontend/src/app/admin/page.tsx` (NEW)
  - Stats cards: Total users, Properties, Revenue, Pending verifications
  - Recent activity feed
  - Quick action buttons

- [ ] Create Property Verification Page
  - File: `homeconnect-frontend/src/app/admin/properties/page.tsx` (NEW)
  - Table: Property, Owner, Submitted date, Documents, Status
  - Filter by: Pending, Approved, Rejected
  - Actions: View documents, Approve, Reject with notes

- [ ] Create Property Verification Detail Modal
  - View all uploaded documents (zoom, download)
  - Verification checklist
  - Approve/Reject buttons
  - Notes field

- [ ] Create User Management Page
  - File: `homeconnect-frontend/src/app/admin/users/page.tsx` (NEW)
  - Table: Name, Email, Role, Status, Joined date
  - Filter by role, status
  - Actions: View profile, Activate/Deactivate, Delete

- [ ] Create Admin Settings Page
  - File: `homeconnect-frontend/src/app/admin/settings/page.tsx` (NEW)
  - Platform settings (commission rate, etc.)
  - Email templates
  - Feature flags

### 4.3 Logic for Hiding Pending Properties

- [x] Update property listing query ✅
  - For public users: Only show `verificationStatus: 'approved'` AND `status: 'available'`
  - For owners: Show all their own properties
  - For admin: Show ALL properties with status indicator
  - Implemented in `property.service.ts` with `userRole` parameter

- [ ] Add "Pending Verification" badge
  - Show on property cards for owners
  - Hide from public listing entirely

---

## Phase 5: ✨ UI/UX Polish (Week 5)

> **Priority:** MEDIUM - User experience improvements

### 5.1 Loading & Error States

- [ ] Add loading skeletons to all pages
  - Property listing grid
  - Dashboard stats
  - Tables

- [ ] Implement toast notifications
  - File: `homeconnect-frontend/src/components/ui/sonner.tsx` (exists)
  - [ ] Add to: Form submissions, API errors, Success messages
  - [ ] Standardize toast messages

- [ ] Create error boundary components
  - File: `homeconnect-frontend/src/components/shared/ErrorBoundary.tsx` (NEW)
  - Catch and display friendly error messages

- [ ] Add empty state illustrations
  - No properties found
  - No bookings yet
  - No payments due

### 5.2 Responsive Design

- [ ] Audit mobile responsiveness
  - [ ] Property listing page
  - [ ] Property details page
  - [ ] Dashboard sidebar
  - [ ] Forms

- [ ] Fix navigation on mobile
  - Hamburger menu
  - Slide-out sidebar

- [ ] Optimize images
  - Use Next.js Image component everywhere
  - Add blur placeholder

### 5.3 Accessibility

- [ ] Add proper ARIA labels
- [ ] Ensure keyboard navigation works
- [ ] Test with screen reader
- [ ] Add focus indicators

### 5.4 Performance

- [ ] Implement pagination on all lists
- [ ] Add infinite scroll option for property listings
- [ ] Optimize bundle size (analyze with `next build --analyze`)
- [ ] Add service worker for offline support (PWA)

---

## Phase 6: 🚀 Pre-Launch (Week 6)

> **Priority:** HIGH - Production readiness

### 6.1 Testing

- [ ] Write unit tests for critical services
  - Auth service
  - Booking service
  - Payment service

- [ ] Write integration tests for APIs
  - Auth flow
  - Property CRUD
  - Booking flow

- [ ] Manual QA testing
  - [ ] Complete user journey: Register → Post Property → Verify → Rent
  - [ ] Payment flow end-to-end
  - [ ] Admin verification flow

### 6.2 Documentation

- [ ] Update README.md with setup instructions
- [ ] Create API documentation (Swagger/OpenAPI)
- [ ] Document environment variables
- [ ] Create deployment guide

### 6.3 Deployment Setup

- [ ] Set up production MongoDB (Atlas)
- [ ] Configure Cloudinary production bucket
- [ ] Set up Stripe production keys
- [ ] Deploy backend (Vercel/Railway/Render)
- [ ] Deploy frontend (Vercel)
- [ ] Set up custom domain
- [ ] Configure SSL certificates
- [ ] Set up monitoring (LogRocket/Sentry)

### 6.4 Final Checklist

- [ ] All environment variables configured
- [ ] Database indexes created
- [ ] Rate limiting active
- [ ] Error logging active
- [ ] Email service working
- [ ] Stripe webhooks configured
- [ ] CORS configured for production domain
- [ ] Security headers configured

---

## 📊 Progress Tracker

| Phase     | Tasks  | Completed | Progress |
| --------- | ------ | --------- | -------- |
| Phase 0   | 7      | 4         | 57%      |
| Phase 1   | 20     | 17        | 85%      |
| Phase 2   | 12     | 0         | 0%       |
| Phase 3   | 16     | 0         | 0%       |
| Phase 4   | 14     | 5         | 36%      |
| Phase 5   | 12     | 0         | 0%       |
| Phase 6   | 16     | 0         | 0%       |
| **Total** | **97** | **26**    | **27%**  |

### Backend Completion: ~85%

All core backend features are implemented:

- ✅ Authentication (JWT, HTTP-only cookies)
- ✅ Admin Property Verification
- ✅ Admin User Management (CRUD, soft delete)
- ✅ Payment System with Escrow (48h hold)
- ✅ Voting & Ranking System
- ✅ Real-Time Chat & Notifications
- ✅ Rate Limiting & Security Headers
- ✅ Property Visibility Logic

---

## 🎯 Milestones

| Milestone                         | Target Date | Status       |
| --------------------------------- | ----------- | ------------ |
| Routes Fixed & APIs Accessible    | Day 2       | ✅ Completed |
| Schemas Updated & Admin APIs Done | Week 1      | ✅ Completed |
| Advanced Backend Features         | Week 2      | ✅ Completed |
| Landlord Dashboard Complete       | Week 3      | ⬜ Pending   |
| Tenant Features & Stripe Working  | Week 4      | ⬜ Pending   |
| Admin Dashboard & Security        | Week 5      | 🔄 Partial   |
| UI Polish Complete                | Week 6      | ⬜ Pending   |
| Production Ready                  | Week 7      | ⬜ Pending   |

---

## 💡 Notes & Decisions

### Architectural Decisions

- Using RTK Query for frontend API calls (already set up)
- Mongoose for ODM (already set up)
- Cloudinary for image storage (already set up)
- Stripe for payments (needs frontend activation)
- Zod for validation (already installed)

### Known Technical Debt

1. ~~Booking routes not connected to main router~~ ✅ FIXED
2. ~~Payment routes have syntax error~~ ✅ FIXED
3. Stripe disabled in frontend
4. ~~No recurring payment model~~ ✅ IMPLEMENTED (Payment model)
5. ~~No admin verification workflow~~ ✅ IMPLEMENTED
6. ~~No user management for admin~~ ✅ IMPLEMENTED

### Advanced Features (IMPLEMENTED ✅)

**Voting & Ranking System:**

- Property model updated with `upvoteCount`, `downvoteCount`, `score`
- Vote model for tracking user votes
- Tenant-only voting restriction
- Properties sorted by score by default
- Files: `src/models/vote/*`

**Escrow Payment System (48-Hour Hold):**

- Payments held in escrow for 48 hours before release
- Cron job for automatic release (`src/jobs/escrow-release.job.ts`)
- Dispute mechanism for problem resolution
- Admin controls for manual release/refund
- Files: `src/models/payment/escrow.*`

**Real-Time Features:**

- Socket.io integration (`src/socket/index.ts`)
- Chat module with message history
- Notification system with push alerts
- Files: `src/models/chat/*`, `src/models/notification/*`

**Security Upgrades:**

- HTTP-only cookies for refresh tokens
- Rate limiting on all routes
- Helmet security headers

### Future Enhancements (Post-MVP)

- Analytics dashboard
- Multi-language support
- Mobile app (React Native)
- Email notifications (SendGrid/Nodemailer)

---

_Last updated: November 25, 2025_
