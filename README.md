# BloodBondhu Server

**Live site:** https://bloodbondhu-client.vercel.app/
**API address:** https://bloodbondhu-server.vercel.app/

BloodBondhu is a blood donation platform for Bangladesh. This repository is the **REST API**: it handles accounts, roles, donation requests, donor search, donation records, funding, dashboard statistics and the chatbot. The web client is a separate repository (**BloodBondhu Client**, add the link here).

## Key features

- Registration with a profile photo, login, and JWT-protected routes
- Roles: donor, volunteer and admin, with active and blocked accounts
- Donation requests with the lifecycle `pending`, `inprogress`, `done`, `canceled`
- Donors can only accept requests for their own blood group, one at a time, and must wait three months between donations
- Donation records that survive even if the request is later deleted
- Public donor search by blood group, district and upazila, only for people who opted in
- Stripe Checkout funding. A payment is confirmed with Stripe when the payer returns to the site and is recorded only once. A signed webhook is built in but not set up yet (see Known limitations)
- Dashboard statistics and request chart data (daily, weekly, monthly)
- Gemini chatbot limited to blood donation questions, with a medical disclaimer
- Bangladesh district and upazila data, validated on every write
- Input validation, rate limits, safe error messages and 33 automated end-to-end tests

## Architecture

```text
  Client (Next.js)  --/api/*-->  Express API  ------>  MongoDB Atlas
                                    |   |
                                    |   +--> Stripe  (Checkout; webhook not set up yet)
                                    |   +--> Gemini  (chatbot)
                                    +--> Better Auth (accounts, sessions, JWT keys)
```

**Request flow.** Each request passes security headers, CORS and logging. Then:
1. `/api/auth/*` goes to Better Auth.
2. `/api/payments/webhook` is read as raw bytes so Stripe's signature can be checked. It is built and tested, but no webhook is registered in Stripe yet.
3. Every other route is parsed, validated with Zod, authenticated, authorized, and handled.

**Authentication.** Better Auth creates the session cookie and signs short-lived JWTs. The API verifies each token's signature, issuer and expiry. It then loads the user's role and status from the database on every request, never from the token, so blocking a user or changing a role takes effect immediately.

**Authorization.** `requireRoles()` guards admin and staff routes. Ownership rules (who can edit a request) live in the service layer. Blocked users can read their own profile and nothing else.

**Donation lifecycle.** Accepting, finishing and deleting a request run in MongoDB transactions. When two donors accept at the same moment, exactly one wins. Finishing a request also writes the donor's donation record in the same transaction.

```text
pending --accept--> inprogress --> done
   |                    |
   +-----> canceled <---+
```

**Data model (MongoDB)**

| Collection | Purpose |
|---|---|
| `user`, `account`, `session`, `jwks` | Owned by Better Auth. `user` also holds role, status, blood group, location and donor settings. |
| `donationRequest` | One per request, including requester and donor details. |
| `donationRecord` | One per completed donation, for donor history. |
| `paymentTransaction`, `funding` | Stripe sessions and verified contributions. |

**Project structure**

```text
src/
  app.ts, server.ts         app factory and serverless entry, local server
  config/                   environment, database, auth, indexes
  middlewares/              JWT auth, roles, rate limits, errors
  modules/                  users, donation-requests, donation-records,
                            funding, dashboard, chatbot, locations, health
  data/                     district and upazila list
  scripts/migrate.ts        converts older data and fills donation records
tests/                      end-to-end tests
```

Each module keeps its routes, controller, validation and, where logic is shared, a service. The full endpoint list and design decisions are in `ARCHITECTURE.md`.

## Tech stack and npm packages

Node.js, TypeScript, Express 5, MongoDB.

| Package | Used for |
|---|---|
| `express` | Web framework |
| `better-auth`, `@better-auth/mongo-adapter`, `jose` | Accounts, sessions and JWTs |
| `mongodb`, `mongoose` | Database driver and connection |
| `zod` | Request validation |
| `stripe` | Payments |
| `helmet`, `cors`, `express-rate-limit` | Security headers, CORS, rate limits |
| `morgan` | Request logging |
| `dotenv` | Environment variables |
| `typescript`, `tsx`, `@types/*` | Development tools |

The chatbot calls the Gemini REST API directly, so it needs no package.

## Run it locally

You need Node.js 20.19 or newer and MongoDB as a replica set (Atlas works).

```bash
npm ci
cp .env.example .env   # fill in the values
npm run dev
```

| Command | Purpose |
|---|---|
| `npm run build` / `npm start` | Production build and run |
| `npm run typecheck` | Type-check source and tests |
| `npm test` | End-to-end tests (needs a local replica set at `mongodb://127.0.0.1:27017/?replicaSet=rs0`, or `TEST_MONGODB_URI`) |
| `npm run migrate` | Report older data; add `-- --apply` to convert it |

The tests use the database `bloodbondhu_test` and **delete it** on every run. Stripe and Gemini are faked in tests.

## Deploying to Vercel

`src/app.ts` exports an app that connects to MongoDB on its first request, which is the entry Vercel detects. Set these in the project's environment variables, then redeploy:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI`, `MONGODB_DB_NAME` | Atlas connection string and database name (Atlas must allow access from anywhere) |
| `BETTER_AUTH_SECRET` | 32+ random characters, unchanged once the database holds users |
| `BETTER_AUTH_URL` | This API's own address |
| `CLIENT_ORIGIN` | https://bloodbondhu-client.vercel.app |
| `TRUST_PROXY` | `1` |
| `COOKIE_CROSS_SITE` | `false` |
| `STRIPE_SECRET_KEY`, `FUNDING_CURRENCY` | Stripe test secret key and `bdt` |
| `STRIPE_WEBHOOK_SECRET` | Optional. Leave empty until a Stripe webhook is created. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini key and model name |

Because `NODE_ENV=production` skips development packages, set the Install Command to `npm install --include=dev`.

**Stripe webhook (not set up yet).** To add it later: in Stripe, create an endpoint at `<API address>/api/payments/webhook` for the events `checkout.session.completed` and `checkout.session.async_payment_succeeded`, copy its signing secret into `STRIPE_WEBHOOK_SECRET`, and redeploy. Until then the webhook route answers 503, which is expected.

## Known limitations

- **No Stripe webhook yet.** Payments work: after paying, the payer returns to the site and the server asks Stripe whether the session was paid, then records it once. But if the payer closes the browser on Stripe's page before returning, that payment is not recorded automatically. Adding the webhook fixes this.
- Refunds and disputes do not change funding totals.

## First admin

Register in the app, then in MongoDB:

```js
db.user.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

## Credits

District and upazila data: [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode), MIT license.
