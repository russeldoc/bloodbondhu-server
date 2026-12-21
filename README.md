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
