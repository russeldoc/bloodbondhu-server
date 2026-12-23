# BloodBondhu — Development Log and Decision History

> Append new entries; do not rewrite history. Keep entries concise but
> specific enough that a future developer can understand what changed
> and why.

## Entry template

``` md
## YYYY-MM-DD — Short title

**Phase/module:**  
**Goal:**  
**Files changed:**  
**Implementation:**  
**Verification:**  
**Decisions:**  
**Issues / follow-up:**  
**Commit:**  
```

## 2026-12-18 --- Initial project planning

**Phase/module:** Planning

**Goal:** Analyze Assignment-10 and define a backend-first
implementation plan with a repeatable context-recovery process.

**Source requirements reviewed:** - Blood Donation Application
objective. - Donor, volunteer, and admin roles. - BetterAuth, MongoDB
adapter, JWT role-based authentication. - Express, MongoDB,
TypeScript/JavaScript, modular pattern. - User profiles and status
management. - Donation request lifecycle and permissions. - Donor search
by blood group, district, and upazila. - Funding through Stripe or
SSLCommerz. - Dashboard statistics. - AI-powered blood donation
chatbot. - Deployment, README, and commit-count requirements.

**Initial technology selections:** - TypeScript. - Express.js. - MongoDB
Atlas. - BetterAuth with JWT verification in Express. - Stripe. - Google
Gemini.

**Architecture direction:** - Feature-based modular backend. - Separate
model, interface, validation, service, controller, and route files where
appropriate. - Centralized environment configuration, middleware,
errors, and route registration.

**Important unresolved items:** - Verify the exact BetterAuth version
and supported JWT integration with Express before implementation. -
Choose frontend component library. - Confirm Stripe account/payment
availability and exact checkout/webhook flow. - Choose deployment
providers. - Confirm test framework. - Clarify ambiguous role
permissions not explicitly specified in the assignment.

**Verification:** Planning only. No application code or endpoint has
been implemented or tested yet.

**Commit:** Documentation commit to be created after adding these files
to GitHub.

## Future entries

Append implementation, testing, bug-fix, and architecture decisions
below using the template above.


## 2026-12-18 — Separate GitHub repositories

**Phase/module:** Project structure and documentation

**Goal:** Separate frontend and backend source code into independent repositories.

**Decision:** Use `bloodbondhu-server` for the Express API and `bloodbondhu-client` for the Next.js application. This is a two-repository arrangement, not a monorepo. Mirror shared project-memory documents in both repositories; the server repository is the canonical shared documentation copy. Keep API contracts synchronized between them.

**Verification:** Repository arrangement requested by the project owner. Actual repository URLs and source-code state are not yet verified.

**Commit:** To be recorded separately in each repository after the documentation update is committed.

## 2026-12-19 — Backend authentication, authorization, and profile retrieval

**Phase/module:** Phase 1 — Backend foundation; Phase 2 — Authentication and security; Phase 3 — User management

**Goal:** Establish the backend foundation, secure API access, and implement the first current-user profile endpoint.

**Files changed:**
- `src/config/`
- `src/middlewares/auth.ts`
- `src/middlewares/authorization.ts`
- `src/routes/index.ts`
- `src/modules/users/users.controller.ts`
- `src/modules/users/users.route.ts`
- `PROGRESS_TRACKER.md`

**Implementation:**
- Configured Express, TypeScript, MongoDB, environment validation, and shared middleware.
- Integrated BetterAuth with MongoDB and JWT authentication.
- Implemented JWT verification and database-backed role and account-status authorization.
- Added `GET /api/users/me`, which retrieves the authenticated user's profile from trusted server-side user data.
- Registered the users router under `/api/users`.

**Verification:**
- TypeScript typecheck passed.
- Production build passed.
- MongoDB connection succeeded and the API started on port 5000.
- `/auth/ok` returned HTTP 200.
- Authenticated donor access succeeded.
- Donor access to an admin-only endpoint returned HTTP 403.
- Blocked-account access to a protected endpoint returned HTTP 403.
- `GET /api/users/me` without authentication returned HTTP 401.
- Authenticated `GET /api/users/me` request succeeded.
- `git diff --check` passed.

**Decisions:**
- BetterAuth remains the authentication authority.
- Application roles and account status are loaded from the database, not trusted from client input.
- Profile retrieval uses the authenticated user's server-side identity.

**Issues / follow-up:**
- Implement `PATCH /api/users/me` with an editable-field allowlist.
- Keep email immutable through profile updates.
- Continue admin user-management APIs.
- Add automated tests for authentication, validation, and authorization edge cases.

**Commit:** Pending.

## 2026-12-20 — Donation request lifecycle implementation

**Phase/module:** Donation request lifecycle

**Implementation:**
- Added donation request creation, listing, retrieval, and editing.
- Added dedicated acceptance, completion, and cancellation operations.
- Added donor eligibility and active-request reservation safeguards.
- Used MongoDB transactions for lifecycle operations.
- Added conditional pending-status protection for request updates.
- Added conflict handling for reservation operations.

**Verification:**
- `npm run typecheck` passed.
- `npm run build` passed.
- `git diff --check` passed.

**Remaining:**
- Commit and push the implementation.
- Perform runtime transaction verification where appropriate.
- Begin donor search.

**Commit:** Pending.

## 2026-12-20 — Privacy-aware public donor search

**Phase/module:** Phase 5 — Donor search

**Goal:** Allow the public to find eligible donors without exposing private account information.

**Files changed:**
- `src/config/auth.ts`
- `src/modules/users/users.controller.ts`
- `src/modules/users/users.route.ts`
- `src/modules/users/users.validation.ts`

**Implementation:**
- Added public `GET /api/users/search`.
- Added blood group, district, and upazila filters with pagination.
- Restricted results to active donor accounts.
- Added donor-controlled `donorSearchVisible` setting, defaulting to false.
- Restricted public search results to name, blood group, district, and upazila.
- Prevented non-donor users from changing donor search visibility.

**Verification:**
- `npm run typecheck` passed.
- `npm run build` passed.
- Public search request returned HTTP 200 with an empty result and pagination metadata.
- Donor opt-in/opt-out behavior has not been runtime-tested.

**Decisions:**
- Public search does not require authentication.
- Donors must explicitly enable search visibility.
- Private contact information and internal account identifiers are not returned.

**Issues / follow-up:**
- Runtime-test donor visibility changes.
- Obtain Bangladesh district/upazila reference data.
- Standardize location values across registration, profiles, and donor search.
- Review database indexes and add automated tests.

**Commit:** Pending.

## 2026-12-21 — Backend audit, fixes and completion

**Phase/module:** Phases 1–8

**Goal:** Check completed claims against the code and requirements, fix gaps, finish the backend.

**Audit findings (confirmed by running the original code):**
- Sign-up from the frontend origin failed with `INVALID_ORIGIN` (no trusted origins).
- Any string was accepted as blood group, district and upazila.
- `/api/auth/update-user` bypassed profile validation.
- A donor could accept their own request.
- No delete endpoint; listing required login, so there was no public pending list.

**Audit findings (from reading code against requirements):**
- Statuses were `accepted/completed/cancelled` and request fields differed from the spec; requester name/email, donation time and donor name/email were not stored.
- Volunteer and admin status updates were missing (admin one commented out).
- No "my requests" listing; any signed-in user could list every request.
- No avatar anywhere; `/users/me` omitted search visibility.
- Donor search ignored eligibility.
- No indexes, README, `.gitignore` in the archive, or tests.

**Implementation:**
- Fixed all of the above.
- Added location data and endpoints, Stripe funding, dashboard statistics and chart, Gemini chatbot, rate limits, indexes, a migration script, README and tests.
- Moved lifecycle logic into a service with one transaction helper.
- Removed `/api/auth-check` and `/api/admin-check` debug routes.
- Upgraded to Mongoose 9.13 / MongoDB driver 7.9 (advisories).

**Verification:**
- Typecheck and build passed; 27/27 end-to-end tests passed on a local MongoDB 8.0 replica set, including concurrent accepts.
- Migration tested on data created by the original server (dry run, apply, re-run).
- `npm audit`: 0 vulnerabilities.
- Not verified: MongoDB Atlas, real Stripe, real Gemini, deployment.

**Decisions:** See `ARCHITECTURE.md` §12.

**Commit:** Pending (the archive had no Git history, so earlier commit claims were not checked).


## 2026-12-23 — Donation records and chatbot retry

**Goal:** Let donors see their donation history; let admins (not volunteers) see anyone's.

**Implementation:**
- New `donationRecord` collection, written inside the transaction that marks a request `done`; idempotent per request.
- `GET /api/users/me/donations` and admin-only `GET /api/users/:id/donations`, with summary (total, last donation, next eligible date).
- Migration script now backfills records for requests already `done`.
- Chatbot retries Gemini 503 responses up to 3 times, then returns 503 with a clear message.
- Applied earlier local fixes: email index name `user_email_uidx`, named `rateLimit` import.

**Verification:** typecheck; 30/30 tests on a local replica set (records survive deletion, no duplicates, role restrictions).

**Decisions:** See `ARCHITECTURE.md` §12. **Commit:** pending.


## 2026-12-23 — Role changes and funding visibility

**Changes (owner instruction):**
- Every role can create requests, accept requests (not their own) and complete donations. Volunteers can edit/delete only their own requests.
- Donor search no longer filters by role; opted-in volunteers and admins appear. Any role can set search visibility.
- `GET /fundings` returns everything to admins/volunteers and only the caller's own contributions and total to others.

**Verification:** typecheck; 32/32 tests (new: volunteer/admin requesting and donating, search inclusion, funding scopes).

**Note:** This departs from PROJECT_MASTER §2.6, which limits volunteers to status updates. Mention it in the README if the brief is used for marking.


## 2026-12-23 — Blood group rule for accepting

Accepting a request now requires the donor's blood group to equal the request's (any role). Requesting any group is unchanged. Test added; the earlier "compatibility not checked" limitation was removed from ARCHITECTURE.md.


## 2026-12-23 — Vercel entry

`src/app.ts` now also default-exports an app that initializes the database, indexes and auth on first request (retrying after a failure with a 503), so Vercel can detect and run it. `server.ts` is unchanged for local use. Verified locally: health, JWKS, 401 and database-down paths; 33/33 tests. Not verified on Vercel itself.
