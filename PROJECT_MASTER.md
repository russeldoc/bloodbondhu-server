# BloodBondhu — Project Master Document

> **Purpose:** This is the high-level source of truth for the Blood
> Donation Application Assignment-10. Read this document before making
> architectural or scope decisions.

## 1. Project identity

-   **Project name:** BloodBondhu
-   **Assignment:** Assignment-10
-   **Primary objective:** Connect blood donors with people who need
    blood through donor registration, donation requests, donor search,
    donation management, funding, and blood-donation information.
-   **Development approach:** Backend first, then frontend integration,
    testing, and deployment.
- **Repository strategy:** Two independent GitHub repositories: `bloodbondhu-server` and `bloodbondhu-client`. Shared project documentation is mirrored in both repositories; the server repository is the canonical shared-documentation copy.
- **Server repository URL:** `TO_BE_ADDED`
- **Client repository URL:** `TO_BE_ADDED`
    be maintained in `PROGRESS_TRACKER.md`.

## 1.1 GitHub repository arrangement

BloodBondhu is **not a monorepo**. Source code is split across two independent repositories:

| Repository | Responsibility |
|---|---|
| `bloodbondhu-server` | Express.js REST API, BetterAuth integration, JWT verification, MongoDB/Mongoose, business rules, authorization, Stripe webhooks, Gemini chatbot API, backend tests and deployment |
| `bloodbondhu-client` | Next.js App Router UI, registration/login screens, dashboards, forms, donor search, funding UI, chatbot UI, API client, frontend tests and deployment |

The client communicates with the server through the documented API. Do not nest one repository inside the other.

Keep the shared project-memory Markdown files in the root of **both** repositories. Treat the copy in `bloodbondhu-server` as the canonical shared record and mirror every shared-document update into `bloodbondhu-client`. Keep the two copies synchronized.

## 2. Assignment requirements

### 2.1 User roles

  -----------------------------------------------------------------------
  Role                                Required capabilities
  ----------------------------------- -----------------------------------
  Donor                               Register, log in, maintain own
                                      profile, search/view donation
                                      requests, create and manage own
                                      requests, accept a request as donor

  Volunteer                           View all donation requests, filter
                                      them, and update donation status
                                      only

  Admin                               Manage users, roles and statuses;
                                      manage all donation requests;
                                      access dashboard statistics and
                                      content/administrative capabilities
  -----------------------------------------------------------------------

Newly registered users must default to the `donor` role. The assignment
says the initial admin can be created by editing the database.

### 2.2 Authentication and account status

-   Registration fields: email, name, avatar, blood group, district,
    upazila, password, confirm password.
-   Blood groups: `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`.
-   New accounts default to status `active`.
-   Admin can change status to `blocked`.
-   Email verification and password reset are not required by the
    assignment.
-   Social login is not required.
-   Blocked users must not be able to create donation requests.
-   Private routes must remain accessible after page reload for
    authenticated users.
-   Private API routes must verify JWTs.

### 2.3 Donor dashboard

-   Dashboard home shows a welcome message and up to three recent
    requests created by the logged-in donor.
-   My Donation Requests shows all requests created by that donor.
-   Request list supports status filtering: `pending`, `inprogress`,
    `done`, `canceled`.
-   Pagination is a challenge requirement; if not implemented, show all
    results in one table.
-   Donor can edit and delete their own requests.
-   Delete must require confirmation in the frontend.
-   For an `inprogress` request, the donor can mark it `done` or
    `canceled`.
-   Donor information is shown while a request is `inprogress`.

### 2.4 Create donation request

Required data: - Requester name and email (read-only in UI; derive
identity from authenticated account on server). - Recipient name. -
Recipient district and upazila. - Hospital name. - Full address. - Blood
group. - Donation date and time. - Request message. - Initial status is
`pending`; clients must not choose the initial status. - Only active
users may create requests.

### 2.5 Admin dashboard and user management

-   Admin dashboard shows total donors/users, total funding, and total
    blood donation requests.
-   All Users table shows avatar, email, name, role, and status.
-   Admin can block/unblock users.
-   Admin can promote donor to volunteer.
-   Admin can promote donor or volunteer to admin.
-   Admin can manage all users' donation requests.

### 2.6 Volunteer dashboard

-   Dashboard home uses the same type of statistics view as admin.
-   Volunteer can see all donation requests and filter them.
-   Volunteer can update donation status only.
-   Volunteer cannot perform other request-management actions reserved
    for admin/donor.

### 2.7 Public pages and donor search

-   Public home page includes navigation, banner, join-as-donor and
    search-donors actions, featured content, contact section, and
    footer.
-   Public donation-request listing shows only `pending` requests.
-   Donation details page is private; unauthenticated visitors are
    redirected to login.
-   Donor search form filters by blood group, district, and upazila.
-   Search results appear after the user submits the form; no donor
    results by default.
-   Return matching eligible/active donors only.

### 2.8 Funding

-   Funding page is private.
-   Show funding records in a table: contributor name, amount, and
    funding date.
-   Users can initiate a contribution through Stripe or SSLCommerz.
-   Total funding appears on admin and volunteer dashboards.
-   A payment must be verified server-side before it is recorded as
    successful.

### 2.9 Challenge requirements

-   JWT verification for private APIs.
-   AI-powered blood donation chatbot covering eligibility, preparation,
    donation process, and aftercare.
-   Chatbot should use clear language and direct users to healthcare
    professionals for personal medical advice.

### 2.10 Optional requirements

-   Animation using Framer Motion or AOS.
-   Download donor search results as PDF.
-   Daily, weekly, and monthly donation-request chart on admin
    dashboard.

### 2.11 Submission and deployment requirements

-   At least 20 meaningful client-side commits.
-   At least 12 meaningful server-side commits.
-   README includes project name, purpose, live URL, key features, and
    npm packages.
-   Frontend configuration keys stored in environment variables.
-   MongoDB credentials stored in environment variables.
-   Production server must not have CORS, 404, or 504 errors.
-   Live site must load correctly.
-   Reloading any route must work.
-   Logged-in users must not be redirected to login when reloading
    private routes.
-   Responsive, visually consistent design with good contrast,
    alignment, spacing, and card sizing.

## 3. Selected technology decisions

These are the current project choices. Change them only by recording a
reason in `ARCHITECTURE.md` and `DEVELOPMENT_LOG.md`.

  Area                   Selected choice
  ---------------------- --------------------------------------------------------------
  Frontend               Next.js App Router
  UI                     Hero UI, DaisyUI, or shadcn/ui (final choice to be recorded)
  Language               TypeScript
  Backend                Node.js + Express.js
  Database               MongoDB Atlas
  ODM                    Mongoose (proposed)
  Authentication         BetterAuth
  API authentication     JWT verification in Express
  Payment                Stripe
  AI provider            Google Gemini
  Backend architecture   Feature-based modular architecture
  Validation             Zod (proposed)
  API testing            Postman (proposed)
  Version control        Git + GitHub

**Important:** BetterAuth is the authentication authority. Do not create
a second unrelated password/session system. Before coding the auth
module, verify the current BetterAuth version's supported JWT/JWKS or
token-sharing approach and document the exact integration. Express must
validate the intended token cryptographically and must not trust user
identity or role values supplied by the browser.

## 4. Scope boundaries

### Required core scope

Authentication, user profiles, role-based access, donation request
lifecycle, admin/volunteer permissions, donor search, funding/payment,
dashboard statistics, JWT-protected APIs, chatbot, responsive frontend,
deployment, README, and required commits.

### Implementation order

Follow `IMPLEMENTATION_ROADMAP.md`. Do not build every module at once.
Complete, test, document, and commit one vertical slice at a time.

## 5. Project working rules

1.  Read this document and the current checkpoint before starting a new
    work session.
2.  Inspect the actual repository state before assuming a task is
    complete.
3.  Never claim a feature is complete until it is implemented and
    tested.
4.  Keep frontend and backend contracts synchronized.
5.  Validate all untrusted request data on the server.
6.  Enforce authorization on the server, not merely by hiding frontend
    controls.
7.  Never expose secrets in source code, logs, screenshots, commits, or
    documentation.
8.  Record architectural decisions and reasons.
9.  Update the tracker and checkpoint at the end of each work session.
10. Use small, meaningful Git commits.

## 6. Source-of-truth hierarchy

If documents disagree, use this order: 1. Original assignment
requirements. 2. Actual implemented and tested repository behavior. 3.
`ARCHITECTURE.md` for accepted technical decisions. 4.
`PROGRESS_TRACKER.md` for current completion status. 5.
`DEVELOPMENT_LOG.md` for decision history. 6. `NEXT_SESSION.md` for the
immediate next action.

Do not silently resolve a conflict. Record it and decide explicitly.

## 7. Related documentation

-   `PROGRESS_TRACKER.md` --- task completion status.
-   `ARCHITECTURE.md` --- structure, schemas, API contracts, security.
-   `DEVELOPMENT_LOG.md` --- chronological implementation and decisions.
-   `NEXT_SESSION.md` --- exact continuation checkpoint.
-   `IMPLEMENTATION_ROADMAP.md` --- detailed phase-by-phase plan.
-   `PROJECT_CONTINUATION_INSTRUCTION.md` --- prompt to resume work in a
    new ChatGPT conversation.
