# BloodBondhu API

Backend for BloodBondhu, which connects blood donors with people who need blood.

**Live URL:** to be added after deployment.

## Features

Registration and JWT-protected APIs (Better Auth), donor/volunteer/admin roles, donation request lifecycle, donor search, Stripe funding, dashboard statistics, Bangladesh location data and a Gemini blood-donation chatbot.

## Setup

Needs Node.js 20.19+ and MongoDB running as a replica set (Atlas works).

```bash
npm ci
cp .env.example .env   # then fill in the values
npm run dev
```

| Command | Purpose |
|---|---|
| `npm run typecheck` | Type-check source and tests |
| `npm run build` / `npm start` | Production build and run |
| `npm test` | End-to-end tests (see below) |
| `npm run migrate` | Report old-format data; add `-- --apply` to convert it |

Tests use the database `bloodbondhu_test` and **drop it** on each run. They expect a local replica set at `mongodb://127.0.0.1:27017/?replicaSet=rs0`; override with `TEST_MONGODB_URI`. Stripe and Gemini are faked.

For local Stripe webhooks: `stripe listen --forward-to localhost:5000/api/payments/webhook`, then put the printed `whsec_` value in `.env`.

## Deploying to Vercel

`src/app.ts` exports an app that connects to MongoDB on its first request, which is the entry Vercel detects. `npm run dev` and `npm start` still use `src/server.ts`.

Set these in the Vercel project (Settings, Environment Variables), then redeploy. Changes only apply to new deployments.

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI`, `MONGODB_DB_NAME` | Your Atlas connection string and database name. Atlas must allow connections from anywhere (Network Access). |
| `BETTER_AUTH_SECRET` | 32+ random characters. Keep it the same as the secret used when the database was created. |
| `BETTER_AUTH_URL` | This API's own public address, for example `https://bloodbondhu-server.vercel.app` |
| `CLIENT_ORIGIN` | The frontend's address, with no trailing slash |
| `TRUST_PROXY` | `1` |
| `COOKIE_CROSS_SITE` | `false` (the frontend proxies `/api`) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FUNDING_CURRENCY` | Stripe test keys and `bdt` |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini key and model name |

Stripe webhook address: `<API address>/api/payments/webhook`, events `checkout.session.completed` and `checkout.session.async_payment_succeeded`.

Check after deploying: `/api/health` answers, and `/api/auth/jwks` returns keys. If either returns a Vercel login page, turn off Deployment Protection for the production domain.

## First admin

Register normally, then in MongoDB:

```js
db.user.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

## npm packages

express, better-auth, @better-auth/mongo-adapter, mongodb, mongoose, jose, zod, stripe, express-rate-limit, helmet, cors, morgan, dotenv.

## Data credit

District and upazila data: [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode), MIT.

The API contract is in `ARCHITECTURE.md`.
