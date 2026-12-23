# BloodBondhu — Next Session Checkpoint

> Update this file before ending every development session.

## Current snapshot — 2026-12-21

- Backend features: implemented; 27 local tests pass.
- External services (Atlas, Stripe, Gemini) and deployment: not verified.
- Frontend: not started. Wait for an explicit request before starting it.

## Immediate next actions (owner)

1. Back up the database.
2. Copy the new files into the repository; keep your `.env` and `.git`. Delete nothing else by hand except the old `dist/`.
3. Add the new `.env` values from `.env.example`, then run `npm ci`.
4. Run `npm run migrate`, read the report, then `npm run migrate -- --apply`. Fix any listed locations.
5. Run `npm run dev` and check `/api/health`.
6. With real keys: one Stripe test payment through the webhook, and a few chatbot questions (English and Bangla).
7. Commit in focused steps, staging files explicitly.

Suggested commits: dependency upgrade; auth hardening and validation; location data; user and search fixes; donation request contract and migration; funding; dashboard; chatbot; tests; docs.

## Donation records (added 2026-12-23)

After deploying this change run `npm run migrate` then `npm run migrate -- --apply` once, to create records for donations that were completed earlier.

## Decisions to confirm

- Request owner can mark done/canceled.
- Volunteers cannot create requests.
- Search visibility is off by default, so the registration form needs a clear opt-in or searches will look empty.
- Stripe does not support Bangladesh-registered businesses. Confirm you can get test keys, or switch to SSLCommerz (also allowed by the assignment).

## Then

- Choose hosting; set `TRUST_PROXY`, `CLIENT_ORIGIN`, `BETTER_AUTH_URL`; configure the Stripe webhook.
- Choose the UI library and the cookie/proxy approach (`ARCHITECTURE.md` §8).
- Frontend, when requested.

## Working rules

- Never commit secrets, JWTs, cookie files or the root `scripts/` folder (`src/scripts/` is committed).
- Never run tests against a database you care about.
- Load roles and status from the database; never trust client identity.
