# BloodBondhu — Architecture and Technical Decisions

> Describes the backend **as implemented** on 2026-12-21. The frontend sections are plans.

## 1. System overview

Two independent repositories (not a monorepo):

- `bloodbondhu-server`: Express API, database, Better Auth, authorization, Stripe, Gemini, tests.
- `bloodbondhu-client`: Next.js UI (not started).

```text
Next.js app ──> Express API ──> MongoDB (replica set / Atlas)
                   ├──> Stripe API <── signed webhooks
                   └──> Gemini API
```

The client never connects to MongoDB and holds no server secrets. Shared documents are mirrored in both repositories; the server copy is canonical.

## 2. Technology

| Concern | Choice |
|---|---|
| Runtime | Node.js >= 20.19, TypeScript (CommonJS) |
| API | Express 5 |
| Database | MongoDB; native driver 7.9, Mongoose 9.13 manages the connection only |
| Authentication | Better Auth 1.7 with the `jwt` plugin (EdDSA, verified with `jose`) |
| Validation | Zod 4 |
| Payments | Stripe Checkout |
| AI | Gemini `generateContent` over REST, `gemini-3.5-flash-lite` by default |
| Tests | `node:test` through `tsx`, against a real replica set |

## 3. Folder structure

```text
src/
  app.ts, server.ts
  config/        env, database (+ transaction helper), auth, indexes
  middlewares/   auth (JWT), authorization (roles/status), rateLimit, errors
  utils/         ApiError, request helpers, constants, dates
  data/          bd-locations.json
  modules/       users, donation-requests, funding, dashboard, chatbot, locations, health
  routes/index.ts
  scripts/migrate.ts
tests/
```

Modules have route, controller and validation files, and a service or model file where logic is shared.

## 4. Data model

**`user`** (owned by Better Auth; this is also the application profile, there is no separate profile collection): `name`, `email`, `image` (returned as `avatar`), `bloodGroup`, `district`, `upazila`, `role` (`donor`|`volunteer`|`admin`), `status` (`active`|`blocked`), `canCreateDonationRequests`, `donorSearchVisible`, `activeDonationRequestId`, `lastDonationAt`, timestamps. Passwords live in Better Auth's `account` collection.

**`donationRequest`**: `createdBy`, `requesterName`, `requesterEmail`, `recipientName`, `recipientDistrict`, `recipientUpazila`, `hospitalName`, `fullAddress`, `bloodGroup`, `donationDate` (UTC midnight of the chosen date), `donationTime` (`HH:mm`), `requestMessage`, optional `units` and `contactNumber`, `donationStatus`, `donorId`, `donorName`, `donorEmail`, timestamps.

**`donationRecord`**: one per completed donation (`requestId` unique): `donorId`, `requestId`, `donatedAt`, `donationDate`, `recipientName`, `hospitalName`, `recipientDistrict`, `recipientUpazila`, `bloodGroup`, `requesterName`. Written in the same transaction that marks a request `done`, and kept if the request is later deleted.

**`paymentTransaction`**: one per checkout session (`stripeSessionId` unique), status `created`|`paid`.

**`funding`**: one per verified payment (`stripeSessionId` unique): `userId`, `contributorName`, `amountMinor`, `currency`, `fundedAt`.

Indexes are created at startup (`config/indexes.ts`).

## 5. Authorization

| Operation | Public | Donor | Volunteer | Admin |
|---|---|---|---|---|
| Public pending list, donor search, chatbot, locations | Yes | Yes | Yes | Yes |
| Read own profile (also when blocked) | No | Yes | Yes | Yes |
| Update own profile | No | Yes | Yes | Yes |
| Request details | No | Yes | Yes | Yes |
| Create request | No | Yes | Yes | Yes |
| Edit / delete request | No | Own | Own | Any |
| List all requests | No | No | Yes | Yes |
| Accept request | No | Not own | Not own | Not own |
| Change status | No | Own or assigned | Any | Any |
| User management | No | No | No | Yes |
| Own donation records | No | Yes | Yes | Yes |
| Anyone's donation records | No | No | No | Yes |
| Give funds | No | Yes | Yes | Yes |
| Funding list and total | No | Own only | All | All |
| Dashboard statistics and chart | No | No | Yes | Yes |

Blocked users get 403 on every protected route except `GET /users/me`. Role and status are read from the database on every request, never from the token.

## 6. Donation state machine

```text
pending ──accept (donor)──> inprogress ──> done
   │                            │
   └────────> canceled <────────┘
```

- `done` and `canceled` are final (they can still be edited or deleted by the owner or an admin).
- Only acceptance can produce `inprogress`, so donor details always exist there.
- Accept, status change and delete run in transactions.
- A donor can only accept requests for their own blood group, and holds one in-progress request at a time and waits three calendar months after a completed donation. (Project rules, not assignment rules.)
- Blood group cannot be edited after a request leaves `pending`.

## 7. API contract

Prefix `/api`. Success: `{ success: true, message, ... }`. Failure: `{ success: false, message, errors? }` with 400, 401, 403, 404, 409, 429, 502, 503 or 500. Lists take `page` and `limit` (max 100) and return `pagination { page, limit, total, totalPages }`.

### Authentication (Better Auth)

| Method | Path | Notes |
|---|---|---|
| POST | `/auth/sign-up/email` | `name, email, password (8+), image (http URL), bloodGroup, district, upazila, donorSearchVisible?` |
| POST | `/auth/sign-in/email` | `email, password` |
| POST | `/auth/sign-out` | |
| GET | `/auth/token` | Session cookie → `{ token }`, a short-lived JWT |

Send `Authorization: Bearer <token>` to the routes below. `/auth/update-user` is disabled. The confirm-password check is the frontend's job.

### Users and locations

| Method | Path | Access | Input / output |
|---|---|---|---|
| GET | `/users/me` | Signed in | `user` |
| PATCH | `/users/me` | Active | `name, avatar, bloodGroup, district, upazila, donorSearchVisible` |
| GET | `/users/search` | Public | Opted-in users of any role. `bloodGroup, district, upazila` all required (encode `+` as `%2B`); `donors[]` with name, blood group, district, upazila |
| GET | `/users/me/donations` | Active | Own donation history: `summary { totalDonations, lastDonationAt, nextEligibleAt, eligibleNow }`, `donations[]`, `pagination` |
| GET | `/users/:id/donations` | Admin only | Same shape for any user; volunteers get 403 |
| GET | `/users` | Admin | `role, status`; `users[]` |
| PATCH | `/users/:id/status` | Admin | `status` |
| PATCH | `/users/:id/role` | Admin | `role` |
| PATCH | `/users/:id/request-permission` | Admin | `canCreateDonationRequests` |
| GET | `/locations/districts` | Public | `districts[]` |
| GET | `/locations/districts/:district/upazilas` | Public | `upazilas[]` |

### Donation requests

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/donation-requests/public` | Public | Pending only, limited fields |
| GET | `/donation-requests/my` | Active | Own requests; `status` filter; `limit=3` for dashboard home |
| GET | `/donation-requests` | Admin, volunteer | All, with `status, bloodGroup, district, upazila` |
| POST | `/donation-requests` | Active (any role) | `recipientName, recipientDistrict, recipientUpazila, hospitalName, fullAddress, bloodGroup, donationDate (YYYY-MM-DD), donationTime (HH:mm), requestMessage, units?, contactNumber?` |
| GET | `/donation-requests/:id` | Active | Donor details hidden from unrelated donors |
| PATCH | `/donation-requests/:id` | Owner, admin | Any of the create fields |
| DELETE | `/donation-requests/:id` | Owner, admin | |
| PATCH | `/donation-requests/:id/accept` | Active (any role, not own request) | Atomic |
| PATCH | `/donation-requests/:id/status` | See §5 | `{ status: "done" \| "canceled" }` |

`/:id/complete` and `/:id/cancel` remain as shortcuts for the status route.

### Funding, dashboard, chatbot

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/payments/checkout-session` | Active | `{ amount }` in taka, 100–500000; returns `checkout { sessionId, url }` |
| GET | `/payments/checkout-session/:sessionId` | Payer | Verifies with Stripe; `payment.paid` |
| POST | `/payments/webhook` | Stripe signature | |
| GET | `/fundings` | Active | Admin/volunteer: all. Others: only their own. `scope` is `all` or `own`; `fundings[]`, `totalAmount`, `currency` |
| GET | `/dashboard/stats` | Admin, volunteer | `stats` |
| GET | `/dashboard/request-chart` | Admin, volunteer | `period=daily\|weekly\|monthly` |
| POST | `/chatbot` | Public, 10/min | `{ message, history?: [{ role, text }] }` → `reply`, `disclaimer` |
| GET | `/health` | Public | |

Stripe returns the browser to `CLIENT_ORIGIN/funding/success?session_id=...` or `/funding?canceled=true`; the frontend must provide those pages.

## 8. Authentication design

Better Auth is the only authority. The API verifies signature (JWKS at `BETTER_AUTH_URL/api/auth/jwks`), issuer, audience, expiry and algorithm, then loads the user from the database. `CLIENT_ORIGIN` is both the CORS origin and Better Auth's trusted origin.

**Open for frontend work:** session cookies between two hosting domains. Preferred: proxy `/api` through Next.js rewrites so cookies are first-party. Alternative: `COOKIE_CROSS_SITE=true`, which some browsers block. Neither is tested yet.

## 9. Environment variables

See `.env.example`. Client will need only `NEXT_PUBLIC_API_BASE_URL` and similar browser-safe values.

## 10. Security checklist

- [x] Authentication and authorization on private routes
- [x] Ownership and blocked-account checks
- [x] Server-derived requester and donor identities
- [x] Input validation and update allowlists
- [x] Atomic request acceptance
- [x] CORS allowlist and Helmet
- [x] Rate limits: search, checkout, chatbot (per process, in memory); Better Auth limits auth in production
- [x] Webhook signature verification and idempotent recording
- [x] Safe error responses
- [ ] Verify `TRUST_PROXY` and rate limiting on the chosen host

## 11. Known limitations

- Location data has no city thanas. City corporations are listed as choices for their district.
- No email verification (not required), so accounts and search listings are unverified.
- Refunds and disputes do not adjust funding totals.
- The chatbot history is supplied by the client; the server keeps none.
- Acceptance requires the donor's blood group to match the request exactly; compatible groups (for example O- giving to A+) are not allowed.

## 12. Decision log

| Date | Decision | Reason |
|---|---|---|
| 2026-12-18 | TypeScript, Express, MongoDB, Better Auth/JWT, Stripe, Gemini | Assignment stack |
| 2026-12-20 | Donor search visibility is opt-in; no contact details returned | Privacy |
| 2026-12-21 | Spec field names and statuses (`inprogress`, `done`, `canceled`) | Code did not match requirements |
| 2026-12-21 | Request owner may mark done/canceled, as well as assigned donor | PROJECT_MASTER §2.3 outranks the earlier §6 design |
| 2026-12-21 | Volunteers cannot create, edit or delete | "Status only" in PROJECT_MASTER §2.6 (**superseded 2026-12-23**) |
| 2026-12-21 | Keep `/donation-requests` path (not `/donations`) | Already implemented |
| 2026-12-21 | Native driver instead of Mongoose models | Matches existing code; Better Auth shares the collections |
| 2026-12-21 | All three search filters required | Matches the search form; avoids listing everyone |
| 2026-12-21 | Mongoose 9 / driver 7.9 | Clears critical driver advisories |
| 2026-12-23 | Donation records are stored as separate documents, only for donations completed on BloodBondhu | History must survive request deletion; self-reported donations are unverifiable |
| 2026-12-23 | Chatbot retries Gemini 503 up to 3 times | Gemini overload is usually brief |
| 2026-12-23 | All roles can request and donate; volunteers manage their own requests and still change any request's status | Owner instruction. Departs from PROJECT_MASTER §2.6 |
| 2026-12-23 | Donor search includes opted-in admins and volunteers | They can donate too |
| 2026-12-23 | Donors see only their own funding; admins and volunteers see all | Owner instruction (privacy) |
| 2026-12-23 | Donors accept only requests that match their own blood group exactly | Owner instruction |
