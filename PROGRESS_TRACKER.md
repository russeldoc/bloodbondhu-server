# BloodBondhu — Progress Tracker

> Update this file whenever a task is completed, tested, blocked, or
> descoped. Do not mark work complete based only on generated code;
> verify it in the repository.

## Project status

- **Overall status:** In progress
- **Current phase:** Phase 3 --- User management
- **Current milestone:** Implement and verify current-user profile retrieval; continue with profile updates and admin user management
- **Last updated:** 2026-12-19
- **Current branch:** main
- **Latest commit:** 0986ce5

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

-   [ ] Create GitHub repository `bloodbondhu-server`.
-   [ ] Create GitHub repository `bloodbondhu-client`.
-   [ ] Add shared project documentation to both repository roots.
-   [ ] Record both actual repository URLs in `PROJECT_MASTER.md`.
-   [ ] Verify shared documentation copies are synchronized.
-   [ ] Confirm frontend UI library.
-   [ ] Confirm backend and frontend deployment targets.
-   [ ] Add root README with project overview.
-   [ ] Create `.gitignore` and safe `.env.example` files.

## Phase 1 --- Backend foundation

- [x] Initialize Node.js and TypeScript backend.
- [x] Configure development and production scripts.
- [x] Install and configure Express.
- [x] Configure environment validation.
- [x] Connect MongoDB Atlas.
- [x] Establish modular folder structure.
- [x] Add CORS and Helmet configuration.
- [x] Add request logging.
- [x] Add centralized 404 and error handlers.
-   [ ] Add `GET /api/health`.
-   [ ] Verify server startup and database connection.

## Phase 2 --- Authentication and security

- [x] Verify current BetterAuth + Express integration approach.
- [x] Configure BetterAuth and MongoDB adapter.
- [x] Configure registration with donor as default role.
- [x] Configure login and session handling.
- [x] Link BetterAuth identity to application user profile.
- [x] Configure JWT issuance/verification contract.
- [x] Implement Express authentication middleware.
- [x] Implement role authorization middleware.
- [x] Implement active/blocked account checks.
-   [ ] Test expired, malformed, and missing tokens.
- [x] Test role escalation and blocked-account attempts.

## Phase 3 --- User management

-   [ ] Define application user profile model.
- [x] Implement `GET /api/users/me`.
-   [ ] Implement `PATCH /api/users/me`.
-   [ ] Keep email immutable through profile update.
-   [ ] Implement admin user listing and filtering.
-   [ ] Implement block/unblock.
-   [ ] Implement donor-to-volunteer promotion.
-   [ ] Implement donor/volunteer-to-admin promotion.
-   [ ] Add authorization and validation tests.

## Phase 4 --- Donation management

-   [ ] Define donation request model and status enum.
-   [ ] Implement create request (server derives requester identity).
-   [ ] Enforce active-account requirement.
-   [ ] Implement public pending-request listing.
-   [ ] Implement request detail endpoint with required access policy.
-   [ ] Implement donor's own request listing.
-   [ ] Implement pagination and status filtering.
-   [ ] Implement owner-authorized edit and delete.
-   [ ] Implement accept request with atomic pending-to-inprogress
    transition.
-   [ ] Store donor identity on acceptance.
-   [ ] Implement valid done/canceled transitions.
-   [ ] Implement admin all-request management.
-   [ ] Implement volunteer read/filter/status-only permissions.
-   [ ] Test concurrent acceptance and unauthorized operations.

## Phase 5 --- Donor search

-   [ ] Obtain Bangladesh district/upazila source data from assignment
    resource.
-   [ ] Decide whether data is bundled or imported into reference
    collections.
-   [ ] Implement blood group/district/upazila filters.
-   [ ] Return active donors only.
-   [ ] Add input validation and indexes.
-   [ ] Test empty and matching search results.

## Phase 6 --- Funding and Stripe

-   [ ] Confirm Stripe account, supported operating model, and test-mode
    access.
-   [ ] Define payment and funding data models.
-   [ ] Implement payment session creation on server.
-   [ ] Implement success/cancel return handling.
-   [ ] Verify payment with Stripe server-side.
-   [ ] Handle webhook signature verification.
-   [ ] Make webhook processing idempotent.
-   [ ] Record successful funding only after verification.
-   [ ] Implement funding history endpoint.
-   [ ] Implement total funding aggregation.
-   [ ] Test success, failure, cancellation, duplicate webhook, and
    invalid signature.

## Phase 7 --- Dashboard statistics

-   [ ] Implement total user/donor count.
-   [ ] Implement total donation request count.
-   [ ] Implement verified total funding.
-   [ ] Restrict statistics endpoint to allowed roles.
-   [ ] Implement daily/weekly/monthly request aggregation if time
    permits.
-   [ ] Test aggregation against known database fixtures.

## Phase 8 --- AI chatbot

-   [ ] Confirm Gemini SDK/API version and model.
-   [ ] Store Gemini API key securely.
-   [ ] Define safe blood-donation system instructions.
-   [ ] Implement chatbot service and endpoint.
-   [ ] Validate input and apply rate limits.
-   [ ] Handle provider errors and usage limits.
-   [ ] Include personal-medical-advice disclaimer.
-   [ ] Test eligibility, preparation, process, aftercare, and off-topic
    prompts.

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

-   [ ] Test backend endpoints with Postman or automated tests.
-   [ ] Test all role and ownership boundaries.
-   [ ] Test validation and error responses.
-   [ ] Test frontend route reloads.
-   [ ] Configure production environment variables.
-   [ ] Configure production CORS allowlist.
-   [ ] Deploy MongoDB-backed Express API.
-   [ ] Deploy Next.js frontend.
-   [ ] Verify live URL and all routes.
-   [ ] Verify payment provider test/live configuration.
-   [ ] Verify no production CORS, 404, or 504 errors.
-   [ ] Complete README.
-   [ ] Confirm at least 12 meaningful server commits.
-   [ ] Confirm at least 20 meaningful client commits.
-   [ ] Final assignment requirement review.

## Current blockers and open questions

  -----------------------------------------------------------------------
  Item                    Status                  Next action
  ----------------------- ----------------------- -----------------------
  BetterAuth JWT          Open                    Verify current
  integration details                             BetterAuth
                                                  documentation and
                                                  selected version before
                                                  implementation

  Frontend UI library     Open                    Choose one and record
                                                  it in `ARCHITECTURE.md`

  Stripe                  Open                    Confirm account and
  availability/account                            payment flow
  configuration                                   suitability

  Hosting provider        Open                    Choose backend and
                                                  frontend deployment
                                                  targets

  Tests framework         Open                    Choose a test runner
                                                  and API testing
                                                  strategy
  -----------------------------------------------------------------------

## Recent verified completions

| Date | Completed item | Verification evidence |
|---|---|---|
| 2026-12-19 | Current-user profile retrieval (`GET /api/users/me`) | Typecheck passed; production build passed; request without token returned HTTP 401; authenticated request succeeded. |
| 2026-12-19 | Authentication and authorization checks | Active donor authentication succeeded; donor admin access returned HTTP 403; blocked donor protected access returned HTTP 403. |
| 2026-12-19 | Backend startup and database connection | MongoDB connected successfully; API listening on port 5000; `/auth/ok` returned HTTP 200. |
| 2026-12-20 | Admin donation-request permission control | Previously implemented and verified as part of user management. |
| 2026-12-20 | Donation request lifecycle implementation | Typecheck and production build passed; lifecycle code reviewed. Runtime transaction verification remains outstanding. |
## Commit count

-   **Server-side meaningful commits:** 0 / 12 minimum (count from `bloodbondhu-server` only)
-   **Client-side meaningful commits:** 0 / 20 minimum (count from `bloodbondhu-client` only)

Update these counts from actual Git history, not estimates.
