# BloodBondhu — Implementation Roadmap

> Work through the phases in order. Each phase has a goal, tasks,
> deliverables, and a definition of done. The roadmap is a plan, not
> evidence of implementation.

## Phase 0 --- Planning and repository setup

**Goal:** Establish the project workspace and documentation before
coding.

### Tasks

1. Create GitHub repository `bloodbondhu-server`.
2. Create the separate GitHub repository `bloodbondhu-client`.
3. Add the shared project-memory documentation to both repository roots.
4. Record both actual repository URLs in `PROJECT_MASTER.md` and verify the documentation copies are synchronized.
3.  Create root README and `.gitignore`.
4.  Decide frontend UI library and hosting providers.
5.  Create separate frontend and backend folders if using a monorepo.
6.  Create safe `.env.example` files.
7.  Record initial decisions.

**Deliverables:** Repository, documentation, README outline, initial Git
commit.

**Definition of done:** Repository is cloneable, documentation is
committed, no secrets are tracked.

## Phase 1 --- Backend foundation

**Goal:** Build a reliable Express + TypeScript application foundation.

### Tasks

1.  Initialize Node.js project and TypeScript.
2.  Add scripts for development, build, and production.
3.  Install Express, Mongoose, dotenv, CORS, Helmet, Morgan, Zod, and
    required type packages.
4.  Configure environment parsing and validation.
5.  Connect to MongoDB Atlas.
6.  Create modular folder structure.
7.  Configure Express JSON parsing and CORS.
8.  Add centralized async error handling.
9.  Add not-found handler.
10. Add `GET /api/health`.
11. Add startup/shutdown handling and database connection checks.

**Deliverables:** Running server, successful database connection, health
endpoint, modular skeleton.

**Definition of done:** Server starts from documented commands; health
route responds; database connection is verified; invalid environment
config fails clearly.

## Phase 2 --- Authentication and API security

**Goal:** Integrate BetterAuth and protect Express APIs with verified
identity.

### Tasks

1.  Check current BetterAuth documentation and installed version.
2.  Confirm the supported way to issue/obtain a JWT for the Express API.
3.  Document token issuer, audience, signing algorithm, key/JWKS source,
    and expiry.
4.  Configure BetterAuth with MongoDB adapter.
5.  Configure registration and login.
6.  Ensure newly registered profiles default to donor and active.
7.  Link BetterAuth user ID to application profile.
8.  Implement Express token verification.
9.  Implement authentication middleware.
10. Implement role middleware.
11. Implement blocked-user checks.
12. Test missing, malformed, expired, wrong-issuer, and wrong-audience
    tokens.
13. Test role escalation attempts.

**Deliverables:** Working login/registration and protected API
middleware.

**Definition of done:** Express accepts only valid tokens from the
chosen auth flow; roles come from trusted profile data; blocked accounts
are denied restricted actions.

## Phase 3 --- User profile and administration

**Goal:** Support user profiles and admin user controls.

### Tasks

1.  Create application profile schema.
2.  Implement current-user profile retrieval.
3.  Implement profile update with editable-field allowlist.
4.  Keep email immutable in profile update.
5.  Implement admin user listing.
6.  Implement active/blocked filtering and pagination if needed.
7.  Implement block/unblock.
8.  Implement role promotion.
9.  Protect all admin operations.
10. Test unauthorized and invalid role changes.

**Deliverables:** User module and admin user-management APIs.

**Definition of done:** A user can update only permitted profile fields;
only admin can manage account status and roles.

## Phase 4 --- Donation request lifecycle

**Goal:** Implement the application's core donation workflow.

### Tasks

1.  Create donation request model and indexes.
2.  Create request with server-derived requester identity.
3.  Force initial status to pending.
4.  Enforce active account requirement.
5.  List public pending requests.
6.  Retrieve private request details for authenticated users.
7.  List a donor's own requests.
8.  Add pagination and status filtering.
9.  Update request with owner/admin permission checks.
10. Delete request with owner/admin permission checks.
11. Accept pending request atomically.
12. Attach donor identity when accepted.
13. Allow assigned donor to mark done or canceled.
14. Implement admin management of all requests.
15. Implement volunteer read/filter/status-only permission.
16. Test status transitions, ownership, and simultaneous acceptance.

**Deliverables:** Complete donation module.

**Definition of done:** All valid workflows work; invalid transitions
and unauthorized actions are rejected; concurrent acceptance cannot
assign one request twice.

## Phase 5 --- Donor search and location reference data

**Goal:** Find donors using assignment-required criteria.

### Tasks

1.  Obtain district/upazila data from the assignment GitHub resource.
2.  Decide static JSON versus database reference collections.
3.  Normalize district/upazila values used by registration and request
    forms.
4.  Implement search by blood group, district, and upazila.
5.  Return only active donors.
6.  Add appropriate indexes.
7.  Validate query parameters.
8.  Test exact and no-result searches.

**Deliverables:** Donor search API and location data source.

**Definition of done:** Search returns only matching active donor
profiles and does not leak private account information.

## Phase 6 --- Funding and Stripe payment

**Goal:** Accept and record contributions securely.

### Tasks

1.  Confirm Stripe account and supported checkout approach.
2.  Create payment transaction and funding models.
3.  Create server-side checkout session.
4.  Return only the required checkout information to frontend.
5.  Configure webhook endpoint.
6.  Verify Stripe webhook signatures.
7.  Verify payment status with trusted provider data.
8.  Process webhook events idempotently.
9.  Prevent duplicate funding records.
10. Implement funding history.
11. Implement total verified funding aggregation.
12. Test successful, failed, canceled, duplicate, and invalid-signature
    cases.

**Deliverables:** Secure payment flow, funding records, funding history
API.

**Definition of done:** Only verified successful payments are counted;
repeated webhook delivery does not duplicate funding.

## Phase 7 --- Dashboard statistics and analytics

**Goal:** Provide dashboard summaries for admin and volunteer.

### Tasks

1.  Aggregate total users/donors.
2.  Aggregate total donation requests.
3.  Aggregate total verified funding.
4.  Restrict statistics to permitted roles.
5.  Add daily/weekly/monthly request aggregation if implementing
    optional challenge.
6.  Test aggregations with known data.

**Deliverables:** Dashboard statistics endpoint and optional time-series
endpoint.

**Definition of done:** Counts match database records and do not count
failed/unverified payments.

## Phase 8 --- AI blood donation chatbot

**Goal:** Provide safe, basic blood donation information.

### Tasks

1.  Confirm Gemini SDK and model supported by the account.
2.  Configure server-only API key.
3.  Create chatbot service.
4.  Define scope: eligibility, preparation, process, aftercare.
5.  Add clear medical disclaimer.
6.  Validate input and limit request size.
7.  Add rate limiting.
8.  Handle provider errors and unavailable service.
9.  Test safe answers and off-topic/personal medical questions.

**Deliverables:** Chatbot API and safety instructions.

**Definition of done:** Chatbot provides general educational
information, does not claim to diagnose, and advises healthcare
professionals for personal medical advice.

## Phase 9 --- Frontend implementation and integration

**Goal:** Build the Next.js experience and connect it to backend APIs.

### Tasks

1.  Set up Next.js App Router and selected UI library.
2.  Integrate BetterAuth registration/login.
3.  Implement persistent authenticated session behavior on reload.
4.  Build public home page and navigation.
5.  Build public pending donation list.
6.  Build registration and login forms.
7.  Build donor profile page.
8.  Build donor dashboard and recent requests.
9.  Build create/edit request forms.
10. Build donor request table, filters, and pagination.
11. Build private request details and accept-donation modal.
12. Build admin dashboard and user management.
13. Build admin all-request management.
14. Build volunteer dashboard and limited request controls.
15. Build donor search form and results.
16. Build funding history and Stripe checkout.
17. Build dashboard charts.
18. Build chatbot interface.
19. Add responsive behavior and consistent visual system.
20. Test page reloads on every route.

**Deliverables:** Integrated responsive frontend.

**Definition of done:** All assignment flows work against deployed or
local APIs; route reloads and authentication persistence work.

## Phase 10 --- Testing, deployment, and submission

**Goal:** Verify the full system and meet submission requirements.

### Tasks

1.  Test all API routes.
2.  Test every role boundary and ownership check.
3.  Test blocked-account restrictions.
4.  Test payment webhook verification and idempotency.
5.  Test chatbot error handling and safety disclaimer.
6.  Test frontend forms, empty states, loading states, and errors.
7.  Test all routes after browser reload.
8.  Configure production secrets and environment variables.
9.  Configure production CORS allowlist.
10. Deploy backend and verify health endpoint.
11. Deploy frontend and configure API URL.
12. Verify production database connection.
13. Verify no CORS, 404, or 504 errors.
14. Complete README with purpose, live URL, key features, and npm
    packages.
15. Confirm at least 12 meaningful server commits and 20 meaningful
    client commits.
16. Perform final requirement-by-requirement audit.

**Deliverables:** Live application, README, verified deployment,
completed Git history.

**Definition of done:** Live application works on direct route
navigation and reload; private routes retain valid sessions; no critical
production errors remain; assignment checklist is satisfied.

## Suggested backend commit sequence

Aim for at least 12 meaningful server commits; the following 18 are a
planning guide, not a reason to create artificial commits.

1.  `chore: initialize backend project`
2.  `chore: configure typescript and development scripts`
3.  `feat: configure mongodb connection`
4.  `feat: establish modular express architecture`
5.  `feat: add centralized error handling`
6.  `feat: integrate betterauth authentication`
7.  `feat: implement jwt verification middleware`
8.  `feat: implement role based authorization`
9.  `feat: implement user profile management`
10. `feat: add admin user management`
11. `feat: implement donation request creation`
12. `feat: implement donation request management`
13. `feat: implement donation filtering and pagination`
14. `feat: implement donor search`
15. `feat: integrate stripe payment processing`
16. `feat: implement dashboard statistics`
17. `feat: integrate ai blood donation chatbot`
18. `test: verify api security and functionality`

Create each commit only when the corresponding work is genuinely
implemented and verified. Maintain the client-side commit count
separately.

## Phase completion protocol

At the end of each phase: 1. Run relevant tests. 2. Review changed
files. 3. Update `PROGRESS_TRACKER.md`. 4. Append an entry to
`DEVELOPMENT_LOG.md`. 5. Update `ARCHITECTURE.md` if decisions/contracts
changed. 6. Update `NEXT_SESSION.md`. 7. Commit the completed work.


## Two-repository development rule

- Complete backend phases in `bloodbondhu-server`; commit and test there.
- Complete frontend phases in `bloodbondhu-client`; commit and test there.
- Keep the shared project-memory files synchronized in both repositories.
- When a phase crosses the API boundary, document the contract first and coordinate server/client implementation without merging the repositories.
- Maintain independent `.gitignore`, `package.json`, lockfiles, environment examples, deployment configuration, and README files.
- Initialize backend code directly at the root of `bloodbondhu-server`; do not create a nested `server/` directory merely to represent the repository.
