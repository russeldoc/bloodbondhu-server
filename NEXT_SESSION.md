# BloodBondhu — Next Session Checkpoint

> Update this file before ending every development session.

## Current snapshot — 2026-12-20

- Backend foundation: implemented.
- Authentication and authorization: implemented.
- User profile and admin management: implemented.
- Donation request lifecycle: implemented and reviewed.
- Typecheck and production build: passed.
- Donation lifecycle commit: pending.
- Frontend: not started.

## Completed and verified

### Backend foundation
- Node.js and TypeScript configured.
- Express application and development/production scripts configured.
- Environment validation implemented.
- MongoDB connection established.
- Modular backend structure established.
- CORS, Helmet, request logging, and centralized error handling configured.
- Server startup and database connection verified.

### Authentication and authorization
- BetterAuth configured with MongoDB adapter.
- Registration and login configured.
- JWT verification middleware implemented.
- Database-backed role authorization implemented.
- Active/blocked account checks implemented.
- Donor authentication verified.
- Donor access to admin-only endpoint correctly rejected with HTTP 403.
- Blocked-user access correctly rejected with HTTP 403.

### User management
- `GET /api/users/me` implemented.
- Unauthenticated request correctly returns HTTP 401.
- Authenticated profile retrieval verified.

### Build verification
- `npm run typecheck` passed.
- `npm run build` passed.

## Important architecture decisions

- Build backend first.
- Keep frontend and backend in separate GitHub repositories.
- Use BetterAuth as the authentication authority.
- Load user role and account status from trusted database records.
- Never trust client-supplied identity or role for protected operations.
- Use feature-based modular Express architecture.
- Keep secrets out of source control and documentation.
- Do not stage or commit `cookies.txt`.

## Immediate next actions

1. Complete documentation updates.
2. Review and commit intended backend changes.
3. Push the checkpoint.
4. Start Donor Search with blood group, district, and upazila filters.
5. Protect private donor information in search results.

## Current incomplete work

- `PATCH /api/users/me`.
- Immutable email enforcement through profile updates.
- Admin user listing and filtering.
- Block/unblock functionality.
- Role promotion and admin authorization tests.
- Automated API test suite.
- Remaining donation, donor search, funding, dashboard, and chatbot modules.
- Frontend implementation and integration.
- Deployment and final submission.

## Current uncommitted changes

Previously observed:

- Modified: `src/routes/index.ts`
- Added: `src/modules/users/`
- Modified: `PROGRESS_TRACKER.md`
- Modified: `DEVELOPMENT_LOG.md`
- Modified: `NEXT_SESSION.md`
- Existing unrelated modification: `cookies.txt` — do not stage or commit.

Recheck `git status --short` before committing.

## Session-end checklist

- [ ] Verify typecheck and production build.
- [ ] Run relevant API tests.
- [ ] Review the complete Git diff.
- [ ] Update `PROGRESS_TRACKER.md`.
- [ ] Append verified work to `DEVELOPMENT_LOG.md`.
- [ ] Update this checkpoint.
- [ ] Commit only intended files.
- [ ] Record the resulting commit hash.

## Two-repository reminder

- `bloodbondhu-server`: backend source, server documentation, API deployment.
- `bloodbondhu-client`: frontend source, client documentation, frontend deployment.
- Keep shared documentation synchronized.
- Track branch names, commit hashes, and meaningful commit counts independently.
- Do not create a nested `server/` directory inside the backend repository.