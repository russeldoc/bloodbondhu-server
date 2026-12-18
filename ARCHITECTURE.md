# BloodBondhu — Architecture and Technical Decisions

> This document describes the intended system design. Mark a decision as
> accepted only after checking compatibility with the chosen package
> versions and deployment environment.

## 1. System overview

### 1.1 Independent repository boundary

BloodBondhu uses two separate GitHub repositories, not a monorepo:

- **`bloodbondhu-server`** owns the Express API, database access, BetterAuth/JWT integration, authorization, payment verification, Gemini integration, backend tests, and API deployment.
- **`bloodbondhu-client`** owns the Next.js application, UI components, forms, dashboards, client-side authentication integration, API calls, frontend tests, and frontend deployment.

The repositories are developed and committed independently. Shared project documentation is mirrored in both repositories. The server repository is the canonical location for shared architecture/API-contract documentation; keep the mirrored client copy synchronized.

The client calls the server through a configured API base URL. It must never connect directly to MongoDB or contain server-only secrets.

### 1.2 System overview

``` text
Browser / Next.js app (`bloodbondhu-client`)
  |
  v
Next.js App Router frontend
  |                 \
  |                  \--> BetterAuth authentication
  |                         |
  v                         v
Express REST API (`bloodbondhu-server`) <--- verified JWT / trusted identity contract
  |
  +--> Authentication / authorization middleware
  |
  +--> Feature modules
  |      +--> Users
  |      +--> Donations
  |      +--> Fundings / Payments
  |      +--> Dashboard
  |      +--> Chatbot
  |
  +--> Mongoose
          |
          v
       MongoDB Atlas

Express payment module <--> Stripe API + signed webhooks
Express chatbot module <--> Google Gemini API
```

The frontend must not connect directly to MongoDB. All business rules
and permission checks belong on the backend.

## 2. Technology choices

  Concern          Choice                         Status
  ---------------- ------------------------------ ---------------------
  Runtime          Node.js                        Selected
  API framework    Express.js                     Assignment-required
  Language         TypeScript                     Selected
  Database         MongoDB Atlas                  Selected
  ODM              Mongoose                       Proposed
  Authentication   BetterAuth                     Assignment-required
  API token        JWT                            Assignment-required
  Validation       Zod                            Proposed
  Payments         Stripe                         Selected
  AI               Google Gemini                  Selected
  API tests        Postman plus automated tests   Proposed
  Frontend         Next.js App Router             Assignment-required

Record package versions in `package.json` and lockfile. Do not rely on
this document for version-specific APIs.

## 3. Repository responsibilities and folder structures

### 3.1 Server repository: `bloodbondhu-server`

The backend is initialized directly at the repository root; do not add an extra `server/` wrapper folder:

```text
bloodbondhu-server/
├── src/
│   ├── config/
│   ├── middlewares/
│   ├── modules/
│   │   ├── users/
│   │   ├── donations/
│   │   ├── fundings/
│   │   ├── payments/
│   │   ├── dashboard/
│   │   └── chatbot/
│   ├── routes/
│   ├── utils/
│   ├── types/
│   ├── app.ts
│   └── server.ts
├── tests/
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

### 3.2 Client repository: `bloodbondhu-client`

```text
bloodbondhu-client/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   │   ├── auth/
│   │   ├── donations/
│   │   ├── donor-search/
│   │   ├── dashboard/
│   │   ├── funding/
│   │   └── chatbot/
│   ├── lib/
│   │   ├── api/
│   │   └── auth/
│   ├── hooks/
│   └── types/
├── public/
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

Keep frontend API types aligned with the server's documented request and response contracts.

### 3.3 Proposed backend module structure (reference)

``` text
server/
├── src/
│   ├── config/
│   │   ├── env.ts
│   │   ├── database.ts
│   │   └── cors.ts
│   ├── middlewares/
│   │   ├── authenticate.ts
│   │   ├── authorize.ts
│   │   ├── check-active-user.ts
│   │   ├── validate-request.ts
│   │   ├── not-found.ts
│   │   └── error-handler.ts
│   ├── modules/
│   │   ├── users/
│   │   ├── donations/
│   │   ├── fundings/
│   │   ├── payments/
│   │   ├── dashboard/
│   │   └── chatbot/
│   ├── routes/
│   │   └── index.ts
│   ├── utils/
│   │   ├── ApiError.ts
│   │   └── asyncHandler.ts
│   ├── types/
│   │   └── express.d.ts
│   ├── app.ts
│   └── server.ts
├── tests/
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

Each feature module should normally contain: - `*.model.ts` --- Mongoose
schema/model. - `*.interface.ts` --- TypeScript types. -
`*.validation.ts` --- Zod request schemas. - `*.service.ts` --- business
logic. - `*.controller.ts` --- HTTP request/response handling. -
`*.route.ts` --- route definitions and middleware.

Keep modules small. Shared concerns belong in `config`, `middlewares`,
and `utils`.

## 4. Data model proposal

### 4.1 Application user profile

BetterAuth owns authentication identity, credentials, and sessions
according to its configured adapter. The application profile stores
assignment-specific fields and is linked to the BetterAuth user ID.

``` ts
type UserRole = "donor" | "volunteer" | "admin";
type UserStatus = "active" | "blocked";
type BloodGroup =
  | "A+" | "A-" | "B+" | "B-"
  | "AB+" | "AB-" | "O+" | "O-";

interface UserProfile {
  authUserId: string; // unique link to BetterAuth identity
  name: string;
  email: string;     // sourced from trusted auth identity
  avatar: string;
  bloodGroup: BloodGroup;
  district: string;
  upazila: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}
```

Do not create a second password field in the profile model. Do not let
public registration payloads choose `role` or `status`.

### 4.2 Donation request

``` ts
type DonationStatus =
  | "pending"
  | "inprogress"
  | "done"
  | "canceled";

interface DonationRequest {
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: BloodGroup;
  donationDate: Date;
  donationTime: string;
  requestMessage: string;
  donationStatus: DonationStatus;
  donorId?: string | null;
  donorName?: string | null;
  donorEmail?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
```

Server derives requester identity from the verified session/token and
profile. The initial status is always `pending`. The client must not set
donor identity or status on creation.

### 4.3 Payment transaction and funding

Suggested separation:

-   `PaymentTransaction`: provider session/intent ID, user ID, amount,
    currency, provider, provider status, internal status, webhook event
    IDs, timestamps.
-   `Funding`: verified contribution record used in funding history and
    dashboard totals.

Never store raw card numbers or security codes. Only create a successful
funding record after trusted provider-side verification. Add unique
indexes for provider transaction/event identifiers to support
idempotency.

### 4.4 Reference data

District/upazila data comes from the assignment resource:
https://github.com/nuhil/bangladesh-geocode

Decide whether to bundle the data as static JSON or import it into
reference collections. Keep district/upazila values consistent across
registration, request creation, and donor search.

## 5. Authorization matrix

  -------------------------------------------------------------------------------
  Operation                Public           Donor       Volunteer           Admin
  ---------------- -------------- --------------- --------------- ---------------
  Register/login              Yes             Yes             Yes             Yes

  Read own profile             No             Yes             Yes             Yes

  Update own                   No             Yes             Yes             Yes
  profile                                                         

  Create donation              No     Active only   Not specified   Not specified
  request                                           by assignment   by assignment

  Read public                 Yes             Yes             Yes             Yes
  pending requests                                                

  Read private                 No   Authenticated   Authenticated   Authenticated
  request details                                                 

  Manage own                   No             Yes              No             Yes
  requests                                                        

  Manage all                   No              No   Status update             Yes
  requests                                                   only 

  Search donors            Search             Yes             Yes             Yes
                       submission                                 

  Block/unblock                No              No              No             Yes
  users                                                           

  Change roles                 No              No              No             Yes

  View funding                 No   Authenticated   Authenticated   Authenticated

  Create funding               No   Authenticated   Authenticated   Authenticated
  payment                                                         

  Dashboard                    No   Donor view as             Yes             Yes
  statistics                            specified                 
  -------------------------------------------------------------------------------

**Clarification required:** The assignment explicitly describes donor
and admin request creation/management, and volunteer status-only
management. It does not clearly specify whether admin/volunteer accounts
can create requests or whether admin can accept a request as donor.
Implement the explicit permissions first and record any chosen
interpretation.

## 6. Donation state machine

Allowed transitions:

``` text
pending -- donor accepts --> inprogress
inprogress -- assigned donor marks complete --> done
inprogress -- assigned donor cancels --> canceled
```

Admin may manage all requests according to the assignment. Volunteer may
update status only; define and test which transitions are permitted for
volunteers. Do not allow arbitrary status jumps.

Acceptance must be atomic: update only when current status is `pending`,
and attach the donor identity in the same database operation. If no
document is updated, return a conflict response because another donor
may have accepted it.

## 7. Proposed API contract

Prefix: `/api`

### Users

  -----------------------------------------------------------------------
  Method                  Path                    Access
  ----------------------- ----------------------- -----------------------
  GET                     `/users/me`             Authenticated

  PATCH                   `/users/me`             Authenticated

  GET                     `/users`                Admin

  GET                     `/users/search`         Public after search
                                                  submission or
                                                  authenticated; finalize
                                                  policy

  PATCH                   `/users/:id/status`     Admin

  PATCH                   `/users/:id/role`       Admin
  -----------------------------------------------------------------------

### Donations

  --------------------------------------------------------------------------
  Method                  Path                       Access
  ----------------------- -------------------------- -----------------------
  POST                    `/donations`               Active authorized
                                                     account

  GET                     `/donations`               Public listing returns
                                                     pending only;
                                                     privileged listing uses
                                                     role rules

  GET                     `/donations/my-requests`   Donor

  GET                     `/donations/:id`           Authenticated

  PATCH                   `/donations/:id`           Owner/admin

  DELETE                  `/donations/:id`           Owner/admin

  PATCH                   `/donations/:id/accept`    Eligible authenticated
                                                     donor

  PATCH                   `/donations/:id/status`    Assigned donor,
                                                     volunteer (limited),
                                                     admin
  --------------------------------------------------------------------------

Use query parameters for pagination and filtering, for example:
`GET /api/donations/my-requests?page=1&limit=10&status=pending`

### Funding and payments

  ------------------------------------------------------------------------------
  Method                  Path                           Access
  ----------------------- ------------------------------ -----------------------
  POST                    `/payments/checkout-session`   Authenticated

  POST                    `/payments/webhook`            Stripe signature
                                                         verification; no user
                                                         session

  GET                     `/fundings`                    Authenticated

  GET                     `/dashboard/stats`             Admin/volunteer; donor
                                                         dashboard data
                                                         separately as needed
  ------------------------------------------------------------------------------

### Chatbot

  -----------------------------------------------------------------------
  Method                  Path                    Access
  ----------------------- ----------------------- -----------------------
  POST                    `/chatbot`              Public or authenticated
                                                  with rate limiting;
                                                  finalize policy

  -----------------------------------------------------------------------

### Health

  Method   Path        Access
  -------- ----------- --------
  GET      `/health`   Public

These are proposed contracts, not proof that endpoints already exist.
Keep the final contract synchronized with frontend implementation.

## 8. Authentication and JWT design --- mandatory investigation

Before implementation, verify: 1. The installed BetterAuth version and
official JWT/token plugin or supported integration. 2. How the frontend
obtains the token. 3. Token issuer, audience, signing algorithm,
key/JWKS source, and expiration. 4. How Express verifies the signature
and claims. 5. How the verified subject maps to the application profile.
6. How role/status changes take effect promptly.

Never decode a JWT and treat the decoded payload as verified. Never
accept a role claim from an untrusted browser-supplied object. Do not
invent a shared secret or assume BetterAuth's session cookie is
automatically an API JWT.

Preferred security properties: - HTTPS in production. - Short-lived
access tokens where supported. - Verify signature, issuer, audience,
expiry, and expected algorithm. - Fetch current role/status from trusted
database data or use a carefully designed revocation strategy. - Protect
secrets and never log tokens.

## 9. Validation and error conventions

-   Validate route params, query strings, and request bodies.
-   Whitelist editable fields.
-   Reject unknown or forbidden fields where practical.
-   Use consistent response shape, for example:
    `{ "success": true, "message": "...", "data": {} }`
-   Use appropriate HTTP statuses: 400 validation, 401 unauthenticated,
    403 forbidden, 404 missing, 409 state conflict, 500 unexpected
    error.
-   Centralize error handling.
-   Avoid exposing stack traces or secrets in production responses.

## 10. Environment variable plan

### Server repository (`bloodbondhu-server`)

Keep server-only secrets in the server repository's local/deployment environment. Never commit the real `.env` file.

```dotenv
NODE_ENV=development
PORT=5000
MONGODB_URI=
FRONTEND_URL=http://localhost:3000
BETTER_AUTH_URL=
BETTER_AUTH_SECRET=
JWT_ISSUER=
JWT_AUDIENCE=
JWT_JWKS_URL=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
GEMINI_API_KEY=
```

### Client repository (`bloodbondhu-client`)

Only browser-safe values may use a `NEXT_PUBLIC_` prefix. For example:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api
```

Set the production API URL in the client deployment environment. Never put MongoDB credentials, BetterAuth secrets, Stripe secret keys, webhook secrets, or Gemini API keys in client variables.

## 12. Security checklist

Names are examples; align them with actual libraries and code.

``` dotenv
NODE_ENV=development
PORT=5000
MONGODB_URI=
FRONTEND_URL=
BETTER_AUTH_URL=
BETTER_AUTH_SECRET=
# JWT/JWKS settings must match the verified BetterAuth integration.
JWT_ISSUER=
JWT_AUDIENCE=
JWT_JWKS_URL=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PUBLISHABLE_KEY=
GEMINI_API_KEY=
```

Do not commit `.env`. Commit only `.env.example` with empty or clearly
fake placeholders. Frontend and backend must each keep their own
public/private environment variables correctly separated. Never expose
server secrets through `NEXT_PUBLIC_` variables.

## 12. Security checklist

-   [ ] Authentication on every private endpoint.
-   [ ] Authorization on every role-restricted endpoint.
-   [ ] Ownership checks for donor-owned requests.
-   [ ] Blocked-account checks on restricted operations.
-   [ ] Server-derived requester/donor identities.
-   [ ] Input validation and safe update allowlists.
-   [ ] Rate limiting on authentication and chatbot endpoints.
-   [ ] CORS allowlist for known frontend origins.
-   [ ] Helmet and secure production settings.
-   [ ] Stripe webhook signature verification.
-   [ ] Idempotent payment processing.
-   [ ] No secrets in Git or logs.
-   [ ] Safe error responses.
-   [ ] Atomic request acceptance.

## 13. Decision log

Add decisions using this format:

  -----------------------------------------------------------------------
  Date              Decision          Reason            Status
  ----------------- ----------------- ----------------- -----------------
  2026-12-18        TypeScript,       Current project   Selected;
                    Express, MongoDB  selections and    integration
                    Atlas,            assignment stack  details pending
                    BetterAuth/JWT,                     
                    Stripe, Gemini                      

  2026-12-18        Modular           Maintainability   Proposed
                    feature-based     and separation of 
                    backend           concerns          

  2026-12-18        Mongoose and Zod  Structured        Proposed; confirm
                                      MongoDB models    during setup
                                      and request       
                                      validation        
  -----------------------------------------------------------------------


## 14. Cross-repository API contract workflow

1. Define endpoints, authentication requirements, request/response schemas, and error formats in this document.
2. Implement and test the contract in `bloodbondhu-server`.
3. Mirror the updated `ARCHITECTURE.md` into `bloodbondhu-client`.
4. Update client API types, request helpers, and UI integration in `bloodbondhu-client`.
5. Verify the client against the running server (or a documented mock contract).
6. Record coordinated changes in `DEVELOPMENT_LOG.md` and update `NEXT_SESSION.md` in both repositories.
7. Commit server and client changes separately in their respective repositories.

A change committed to one repository is not automatically present in the other.
