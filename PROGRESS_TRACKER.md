# BloodBondhu — Progress Tracker

> Do not mark work complete based only on generated code; verify it.

## Project status

- **Overall status:** In progress
- **Current phase:** Backend verification with real services
- **Current milestone:** Migrate data, test Stripe and Gemini with real keys, commit
- **Last updated:** 2026-12-21
- **Latest committed version:** 4e839e8 (as previously recorded; not checkable from the archive)
- **Current uncommitted work:** Audit fixes and backend completion

## Audit of earlier `[x]` items (2026-12-21)

| Claim | Finding | Now |
|---|---|---|
| Configure registration with donor default | Worked, but no avatar and values unvalidated; frontend origin rejected | Fixed |
| Implement `PATCH /me` | Worked, but `/auth/update-user` bypassed it | Fixed |
| Admin listing | Avatar missing | Fixed |
| Define request structure and transitions | Names and statuses did not match the spec | Fixed |
| Pending-request listing | No public pending list | Fixed |
| Request editing with ownership | Worked for pending only | Fixed |
| Donor acceptance with eligibility | Own request could be accepted | Fixed |
| Store donor identity | ID only, no name or email | Fixed |
| Completion and cancellation | Missing volunteer/admin paths | Fixed |
| Donor search, active donors only | Ignored eligibility | Fixed |
| Backend foundation items, JWT, role and blocked checks | Confirmed | Covered by tests |

## Repository status

- [ ] Create GitHub repository `bloodbondhu-server`.
- [ ] Create GitHub repository `bloodbondhu-client`.
- [ ] Record both repository URLs in `PROJECT_MASTER.md`.
- [ ] Add shared documentation to both repository roots.
- [ ] Verify shared documentation copies are synchronized.
- [ ] Track server and client Git branches/commit hashes separately.

## Status legend

-   `[ ]` Not started
-   `[-]` In progress
-   `[x]` Implemented and verified
-   `[!]` Blocked / needs decision
-   `[~]` Deferred / optional

## Phase 0 --- Planning and repository setup

- [ ] Create GitHub repository `bloodbondhu-server` (not verifiable here).
- [ ] Create GitHub repository `bloodbondhu-client`.
- [ ] Add shared project documentation to both repository roots.
- [ ] Record both actual repository URLs in `PROJECT_MASTER.md`.
- [ ] Verify shared documentation copies are synchronized.
- [ ] Confirm frontend UI library.
- [ ] Confirm backend and frontend deployment targets.
- [x] Add root README with project overview.
- [x] Create `.gitignore` and safe `.env.example` files.

## Phase 1 — Backend foundation

- [x] Node.js/TypeScript, scripts, Express, environment validation.
- [x] MongoDB connection, modular structure.
- [x] CORS, Helmet, logging, 404 and error handlers, health check.
- [x] Database indexes.
- [ ] Verify startup against your Atlas cluster after this update.

## Phase 2 — Authentication and security

- [x] Better Auth with MongoDB adapter, JWT issue and verification.
- [x] Registration with avatar, validated fields and donor default.
- [x] Trusted frontend origin.
- [x] Authentication, role and active/blocked middleware.
- [x] Test expired, tampered, malformed and missing tokens.
- [x] Test role escalation and blocked-account attempts.

## Phase 3 — User management

- [x] `GET` / `PATCH /api/users/me`, email immutable.
- [x] Admin listing and filtering with avatar.
- [x] Block/unblock, role changes, request-creation permission.

## Phase 4 — Donation management

- [x] Spec-aligned structure and statuses.
- [x] Create, public list, my requests, all requests, details.
- [x] Edit and delete with ownership checks.
- [x] Atomic acceptance with donor details.
- [x] Done/canceled for owner, assigned donor, volunteer, admin.
- [x] Verify transaction behavior at runtime (local replica set).
- [x] Automated lifecycle tests.
- [x] Migration script for old records.
- [ ] Run the migration on your database.

## Phase 5 — Donor search

- [x] Public search: active, visible, eligible donors; public fields only.
- [x] Donor opt-in/opt-out tested.
- [x] Bangladesh location data bundled and validated.
- [x] Automated donor-search tests.

## Phase 6 — Funding and Stripe

- [!] Confirm Stripe account availability (Bangladesh is not supported for businesses).
- [x] Data models, checkout session, server-side confirmation.
- [x] Webhook signature verification and idempotent recording.
- [x] Funding history and total.
- [x] Tests for unpaid, bad signature and duplicate delivery (Stripe network calls faked).
- [-] Success/cancel return handling (URLs set; pages belong to the frontend).
- [ ] Real Stripe test-mode payment.

## Phase 7 — Dashboard statistics

- [x] User, donor, request and funding totals.
- [x] Admin/volunteer restriction.
- [x] Daily/weekly/monthly chart data.
- [x] Aggregation tests.

## Phase 8 — AI chatbot

- [x] Endpoint, validation, rate limit, provider error handling.
- [x] Safety instructions and medical disclaimer.
- [x] Tests with a faked provider.
- [ ] Set a real API key and confirm the model responds.
- [ ] Test eligibility, preparation, process, aftercare and off-topic prompts.

## Phase 7b --- Donation records (added 2026-12-23)

- [x] Record saved when a request is marked done; survives request deletion.
- [x] Donor history endpoint with last and next-eligible dates.
- [x] Admin-only access to another user's records; volunteers blocked.
- [x] Backfill in migration script.
- [x] Automated tests.
- [ ] Run the migration on your database to backfill old donations.

## Phase 9 --- Frontend integration

-   [ ] Integrate BetterAuth flows with Next.js.
-   [ ] Integrate authenticated API calls and token handling.
-   [ ] Build public home page.
-   [ ] Build registration and login pages.
-   [ ] Build donor dashboard and profile.
-   [ ] Build donor request pages and forms.
-   [ ] Build public pending request listing and private details.
-   [ ] Build admin user and request management.
-   [ ] Build volunteer request management.
-   [ ] Build donor search.
-   [ ] Build funding page and Stripe checkout.
-   [ ] Build dashboard statistics/charts.
-   [ ] Build chatbot UI.
-   [ ] Verify private-route reload persistence.
-   [ ] Verify responsive layouts and consistent visual design.

## Phase 10 --- Testing, deployment, and submission

- [x] Test backend endpoints with automated tests (local).
- [-] Test all role and ownership boundaries (main paths covered, not exhaustive).
- [x] Test validation and error responses.
-   [ ] Test frontend route reloads.
-   [ ] Configure production environment variables.
-   [ ] Configure production CORS allowlist.
-   [ ] Deploy MongoDB-backed Express API.
-   [ ] Deploy Next.js frontend.
-   [ ] Verify live URL and all routes.
-   [ ] Verify payment provider test/live configuration.
-   [ ] Verify no production CORS, 404, or 504 errors.
- [-] Complete README (live URL missing).
-   [ ] Confirm at least 12 meaningful server commits.
-   [ ] Confirm at least 20 meaningful client commits.
-   [ ] Final assignment requirement review.

## Current blockers and open questions

| Item | Status | Next action |
|---|---|---|
| Stripe availability | Open | Confirm test keys or choose SSLCommerz |
| Gemini key | Open | Create and test |
| Frontend UI library | Open | Choose one |
| Hosting and cross-domain cookies | Open | Choose hosts; see ARCHITECTURE.md §8 |
| `IMPLEMENTATION_ROADMAP.md`, `PROJECT_CONTINUATION_INSTRUCTION.md` | Referenced but not in the archive | Add them or remove the references |

## Recent verified completions

| Date | Completed item | Verification evidence |
|---|---|---|
| 2026-12-19 | Current-user profile retrieval (`GET /api/users/me`) | Typecheck passed; production build passed; request without token returned HTTP 401; authenticated request succeeded. |
| 2026-12-19 | Authentication and authorization checks | Active donor authentication succeeded; donor admin access returned HTTP 403; blocked donor protected access returned HTTP 403. |
| 2026-12-19 | Backend startup and database connection | MongoDB connected successfully; API listening on port 5000; `/auth/ok` returned HTTP 200. |
| 2026-12-20 | Admin donation-request permission control | Previously implemented and verified as part of user management. |
| 2026-12-20 | Donation request lifecycle implementation | Typecheck and production build passed; lifecycle code reviewed. Runtime transaction verification remains outstanding. |
| 2026-12-20 | Privacy-aware public donor search implementation | Typecheck and production build passed; public search endpoint returned HTTP 200 with pagination. Donor opt-in/opt-out runtime behavior remains unverified. |
| 2026-12-21 | Backend audit and completion | 27/27 tests, typecheck, build, migration check, 0 audit findings; external services not tested. |

## Commit count

-   **Server-side meaningful commits:** 0 / 12 minimum (count from `bloodbondhu-server` only)
-   **Client-side meaningful commits:** 0 / 20 minimum (count from `bloodbondhu-client` only)

Update these counts from actual Git history, not estimates.
