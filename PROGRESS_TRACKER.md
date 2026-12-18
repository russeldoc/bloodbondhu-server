# BloodBondhu — Progress Tracker

> Update this file whenever a task is completed, tested, blocked, or
> descoped. Do not mark work complete based only on generated code;
> verify it in the repository.

## Project status

-   **Overall status:** Not started
-   **Current phase:** Phase 0 --- planning and repository setup
-   **Current milestone:** Create/confirm both GitHub repositories, synchronize project docs, and initialize backend
-   **Last updated:** 2026-12-18
-   **Current branch:** To be recorded
-   **Latest commit:** To be recorded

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

-   [ ] Initialize Node.js and TypeScript backend.
-   [ ] Configure development and production scripts.
-   [ ] Install and configure Express.
-   [ ] Configure environment validation.
-   [ ] Connect MongoDB Atlas.
-   [ ] Establish modular folder structure.
-   [ ] Add CORS and Helmet configuration.
-   [ ] Add request logging.
-   [ ] Add centralized 404 and error handlers.
-   [ ] Add `GET /api/health`.
-   [ ] Verify server startup and database connection.

## Phase 2 --- Authentication and security

-   [ ] Verify current BetterAuth + Express integration approach.
-   [ ] Configure BetterAuth and MongoDB adapter.
-   [ ] Configure registration with donor as default role.
-   [ ] Configure login and session handling.
-   [ ] Link BetterAuth identity to application user profile.
-   [ ] Configure JWT issuance/verification contract.
-   [ ] Implement Express authentication middleware.
-   [ ] Implement role authorization middleware.
-   [ ] Implement active/blocked account checks.
-   [ ] Test expired, malformed, and missing tokens.
-   [ ] Test role escalation and blocked-account attempts.

## Phase 3 --- User management

-   [ ] Define application user profile model.
-   [ ] Implement `GET /api/users/me`.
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

No implementation has been verified yet. Add dated entries here only
after testing.

  Date   Completed item   Verification evidence
  ------ ---------------- -----------------------
  ---    ---              ---

## Commit count

-   **Server-side meaningful commits:** 0 / 12 minimum (count from `bloodbondhu-server` only)
-   **Client-side meaningful commits:** 0 / 20 minimum (count from `bloodbondhu-client` only)

Update these counts from actual Git history, not estimates.
