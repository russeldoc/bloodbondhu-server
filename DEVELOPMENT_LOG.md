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