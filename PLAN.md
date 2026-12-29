# HiramBayan — Project Plan

## 1. Goal
Build "HiramBayan", a Filipino community tool-sharing app where kapitbahay can list tools, request bookings, message each other, and build trust through reviews. Deliver a cross-platform MVP (iOS/Android/Web) with a secure API and basic admin oversight. Brand tone: warm, community-first, trustworthy, and Pinoy-friendly (clear Taglish microcopy where appropriate).

## 2. Architecture
**Monorepo layout (npm/pnpm workspaces)**
- `apps/mobile/` — Expo (React Native + Expo Router, TypeScript) universal client for iOS, Android, and Web.
- `apps/api/` — Node.js + Express + TypeScript REST API.
- `packages/shared/` (optional, MVP-light) — shared types/constants (e.g., enums, DTO shapes).
- `prisma/` (inside `apps/api/`) — Prisma schema, migrations, SQLite DB file (dev).

**Responsibilities**
- **Mobile/Web app:** UI, navigation, form validation, auth token storage, image picker/upload, optimistic/loading states, calendar/date selection.
- **API:** auth, authorization, business rules (availability/conflicts), validation, file upload handling, notifications/reminders, admin actions, metrics aggregation.
- **Prisma + SQLite:** persistence, relations, constraints, migrations. SQLite for MVP/dev; schema kept portable for future Postgres migration.

## 3. Data Model (Prisma/SQLite practical)
> Notes: Use `String` IDs (cuid/uuid), `DateTime` for times, enums as Prisma enums (SQLite stores as strings), booleans/ints as native types. Store photo URLs/paths, not blobs.

- **User**: `id`, `email` (unique), `passwordHash`, `name`, `avatarUrl?`, `area` (neighborhood/city/zip), `locationNote?`, `bio?`, `role` (`MEMBER|ADMIN`), `status` (`ACTIVE|SUSPENDED`), `trustScore` (int, default 100; deducted on violations), `ratingAvg` (float, default 0), `ratingCount` (int, default 0), `createdAt`.  
  Relations: tools, bookingsAsBorrower, bookingsAsOwner, messagesSent, reviewsGiven, reviewsReceived, reportsMade.

- **Tool**: `id`, `ownerId` (FK User), `title`, `description`, `category`, `condition` (`NEW|GOOD|FAIR|WORN`), `photos` (JSON string array of URLs), `availabilityRules` (JSON: days/blackout notes), `depositCents?`, `feeCents?` (per day, optional), `isActive`, `createdAt`, `updatedAt`.  
  Relations: owner, bookings, reviews, reports. Index: `(ownerId, isActive)`, `(category)`.

- **Booking**: `id`, `toolId`, `borrowerId`, `ownerId` (denormalized for queries), `startDate`, `borrowDays` (how long), `intendedUse` (what it will be used for), `returnDueAt` (when it must be returned), `status` (`PENDING|APPROVED|IN_TRANSIT|DECLINED|CANCELLED|PICKED_UP|RETURNING|RETURNED|OVERDUE`), `returnedAt?`, `violationType?` (`LATE_RETURN|DAMAGE|MISUSE|NO_SHOW`), `trustPenalty` (points deducted), `note?`, `createdAt`.  
  Relations: tool, borrower, owner. Index: `(toolId, startDate, returnDueAt)`, `(borrowerId)`, `(ownerId, status)`.
- **Trust rule (actual feature):** on owner-confirmed return, if `returnedAt > returnDueAt` the booking is marked `LATE_RETURN` and borrower `trustScore` is reduced by `min(50, max(5, lateDays * 5))`.

- **Message**: `id`, `bookingId?` (FK, nullable for general thread) / `threadKey`, `senderId`, `recipientId`, `body`, `readAt?`, `createdAt`.  
  Relations: sender, recipient, booking. Index: `(recipientId, readAt)`, `(bookingId, createdAt)`.

- **Review**: `id`, `bookingId` (unique), `reviewerId`, `revieweeId`, `toolId`, `rating` (1-5), `comment?`, `createdAt`.  
  Relations: booking, reviewer, reviewee, tool. Constraint: one review per booking per reviewer role (MVP: borrower reviews owner/tool after return).

- **Report**: `id`, `reporterId`, `targetType` (`USER|TOOL|REVIEW|MESSAGE`), `targetId`, `reason`, `details?`, `status` (`OPEN|REVIEWED|ACTIONED|DISMISSED`), `adminNote?`, `createdAt`, `resolvedAt?`.  
  Relations: reporter.

- **Notification** (in-app): `id`, `userId`, `type` (`BOOKING_REQUEST|BOOKING_DECISION|MESSAGE|DUE_SOON|OVERDUE|SYSTEM`), `title`, `body`, `data` (JSON), `readAt?`, `createdAt`.  
  Index: `(userId, readAt, createdAt)`.

## 4. API Endpoints (REST, `/api/v1`)
**Auth** (`Authorization: Bearer <JWT>` for protected routes)
- `POST /auth/register` — create account (email, password, name, area). Public.
- `POST /auth/login` — authenticate, return access token (+ refresh if used). Public.
- `POST /auth/logout` — invalidate refresh token (if implemented). Auth.
- `GET /auth/me` — current user profile. Auth.
- `PATCH /auth/me` — update own profile/location/avatar. Auth.

**Users / Profiles**
- `GET /users/:id` — public profile (name, area, ratings, active listings). Auth.
- `GET /users/:id/reviews` — reviews received. Auth.

**Tools / Listings**
- `GET /tools` — list/search tools (`q`, `category`, `area`, `availableFrom/To`). Auth.
- `POST /tools` — create listing (photos, rules, deposit/fee). Auth (member).
- `GET /tools/:id` — tool detail + availability summary. Auth.
- `PATCH /tools/:id` — update own listing. Auth (owner).
- `DELETE /tools/:id` — deactivate/delete own listing. Auth (owner/admin).
- `POST /tools/:id/photos` — upload photo(s) (multipart). Auth (owner).

**Bookings**
- `POST /bookings` — request booking (toolId, dates). Auth; validates conflicts.
- `GET /bookings` — list my bookings (`role=borrower|owner`, `status`). Auth.
- `GET /bookings/:id` — booking detail. Auth (participant/admin).
- `PATCH /bookings/:id/approve` — owner approves. Auth (owner).
- `PATCH /bookings/:id/decline` — owner declines. Auth (owner).
- `PATCH /bookings/:id/cancel` — borrower/owner cancels (rules by status). Auth (participant).
- `PATCH /bookings/:id/pickup` — mark picked up. Auth (owner/participant per rule).
- `PATCH /bookings/:id/return` — mark returned. Auth (owner).
- `GET /tools/:id/availability` — booked/blocked date ranges for calendar. Auth.

**Messaging & Notifications**
- `GET /bookings/:id/messages` — list thread messages. Auth (participant).
- `POST /bookings/:id/messages` — send message. Auth (participant).
- `GET /notifications` — list my notifications. Auth.
- `PATCH /notifications/:id/read` — mark read. Auth.
- `POST /notifications/read-all` — mark all read. Auth.

**Reviews & Reports**
- `POST /bookings/:id/review` — create review after return. Auth (borrower/participant).
- `POST /reports` — report user/tool/review/message. Auth.
- `GET /reports/mine` — optional: my submitted reports. Auth.

**Admin**
- `GET /admin/metrics` — basic counts (users, listings, bookings, open reports). Auth (admin).
- `GET /admin/users` — list/search users. Auth (admin).
- `PATCH /admin/users/:id/status` — suspend/reactivate. Auth (admin).
- `GET /admin/reports` — list/filter reports. Auth (admin).
- `PATCH /admin/reports/:id` — review/action/dismiss report. Auth (admin).
- `PATCH /admin/tools/:id` — deactivate/restore listing. Auth (admin).

## 5. Mobile/Web Screens (key flows)
- **Auth:** Sign In, Sign Up, Forgot/Reset (MVP: basic reset or placeholder).
- **Onboarding/Profile:** set area/location, edit profile, view my ratings.
- **Home/Discover:** search/filter tools by category/area/availability; tool cards.
- **Tool Detail:** photos, condition, rules, deposit/fee, owner rating, availability calendar, "Request to borrow".
- **Create/Edit Listing:** form + photo upload + availability rules + deposit/fee.
- **Booking Request:** date picker, conflict check, confirm request.
- **Bookings (My Activity):** tabs Borrowing / Lending; status badges; actions (approve/decline/cancel/pickup/return).
- **Booking Detail:** timeline/status, participants, pickup/return info, message thread entry, review CTA.
- **Messages:** inbox/thread list, booking-scoped chat screen.
- **Notifications:** list with deep links to booking/message.
- **Review/Report:** post-return rating form; report modal/screen.
- **Admin Dashboard (web-first/admin role):** metrics cards, users table, listings moderation, reports queue/detail.

## 6. MVP Milestones (ordered)
1. **Foundation:** monorepo setup, Expo Router app shell, Express+TS API skeleton, Prisma+SQLite schema/migration, env config, shared error/response conventions.
2. **Auth & Profiles:** register/login/JWT, `me` endpoints, profile screen/edit, secure route guards.
3. **Tool Listings:** CRUD + photo upload (local storage MVP), discover/search/detail screens.
4. **Availability & Booking Flow:** booking request, conflict validation, owner approve/decline/cancel, calendar availability view, pickup/return status transitions.
5. **Messaging & Notifications:** booking-scoped messages, in-app notification records, due-soon/overdue reminder job (simple scheduled check).
6. **Reviews & Trust:** post-return reviews, rating aggregation, report/flag flow.
7. **Admin Dashboard:** admin-only routes/screens for users/listings/reports + basic metrics.
8. **Hardening & MVP Release:** validation polish, empty/error states, seed data, smoke tests, README/run scripts.

## 7. Security & Quality Notes
- **Auth:** hash passwords with bcrypt/argon2; short-lived JWT access tokens; role-based middleware (`member`, `admin`); owner/participant authorization checks on every resource.
- **Validation:** validate all inputs at API boundary (e.g., Zod); enforce date/range logic and booking state machine server-side.
- **File uploads:** accept only images (mime + extension), size limit, randomized filenames, store outside executable paths; sanitize metadata; MVP local disk with static serving, abstract storage for S3 later.
- **Rate limiting & abuse:** rate limit auth/report/message endpoints; basic CORS allowlist; helmet headers; request size limits.
- **Data safety:** Prisma parameterized queries (default); never expose password hashes; log server errors without secrets.
- **Quality:** TypeScript strict where practical, lint/format, API integration tests for critical flows (auth, booking conflict, status transitions), manual Expo smoke test on web + one mobile target.

## 8. Acceptance Criteria for MVP
- A user can register, log in, set area/profile, and view another user's profile/rating.
- A user can create/edit/deactivate a tool listing with photos, category, condition, availability rules, and optional deposit/fee.
- A borrower can create a hiram request with **borrow duration (days)**, **intended use**, **start date**, and a computed **return due date**; conflicting approved bookings are blocked; owner can approve/decline; both can see status updates.
- Owner/borrower can mark pickup and return; overdue bookings are flagged and generate reminders/notifications. If return is late, the system records a violation and deducts borrower trust score.
- Participants can exchange in-app messages for a booking and receive in-app notifications for key events.
- After a completed return, borrower can leave a rating/review; aggregate rating updates on the owner/tool context as designed.
- Users can report a user/listing/message; admins can review reports, manage users/listings, and view basic metrics.
- All protected endpoints enforce authentication/authorization; invalid input and unauthorized actions return clear errors.
- App runs locally: API + SQLite migrations + Expo web/mobile dev flow documented by scripts/config (implementation milestone). 
