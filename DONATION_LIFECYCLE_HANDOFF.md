# BloodBondhu — Donation Lifecycle Handoff

**Purpose:** Continue backend development in a new ChatGPT conversation without relying on incomplete conversation history.

## 1. Project and development environment

- Project: BloodBondhu
- Repository: `bloodbondhu-server`
- Branch: `main`
- Backend: TypeScript, Express 5, MongoDB, Better Auth, Zod
- Local API: `http://localhost:5000`
- Database: MongoDB Atlas, database name `bloodbondhu`
- Development environment: Windows, Git Bash UCRT64, VS Code
- Git remote: `https://github.com/russeldoc/bloodbondhu-server.git`

## 2. Development rules — follow strictly

1. Work on the backend first. Frontend comes later.
2. Complete one focused implementation task at a time.
3. Before suggesting code changes, inspect the actual current source.
4. Never assume that previously discussed code is still unchanged.
5. Identify the exact file and exact location to modify.
6. Give beginner-friendly, step-by-step instructions.
7. After each step, wait for the user's terminal output before proceeding.
8. Do not request `.env`, passwords, JWTs, cookies, or other secrets.
9. Do not use `git add .`. Stage only explicitly named files.
10. Do not stage `cookies.txt`, `admin-cookies.txt`, or local development scripts.
11. Run `npm run typecheck` and `npm run build` at appropriate checkpoints.
12. Avoid repeatedly testing the same endpoints when one meaningful verification is sufficient.
13. Explain when a feature is ready to commit and provide the exact Git commands.
14. Distinguish verified facts from assumptions and unresolved questions.
15. If conversation context becomes too large or uncertain, proactively recommend a checkpoint and new conversation.

## 3. Previously implemented backend features

The following features have been implemented in earlier work:

- Express and MongoDB backend foundation.
- Better Auth email/password authentication.
- JWT authentication and middleware.
- Role-based authorization for donor and admin users.
- Active/blocked account protection.
- User profile retrieval and update.
- Admin user listing with filters and pagination.
- Admin user status and role management.
- Admin control over whether a user can create donation requests.

Previously reported successful checks include:

```bash
npm run typecheck
npm run build
```

The user has also confirmed successful Git pushes for earlier user-management features.

**Important:** Check the current Git history and working tree before assuming which recent features have been committed.

## 4. Donation lifecycle — agreed requirements

### Creating requests

- Authenticated active users can create donation requests.
- A user with `canCreateDonationRequests: false` must receive a 403 response.
- This restriction must not block the user's entire account.
- The permission defaults to `true` for existing users without the field.

### Editing requests

- Only the request owner or an admin can edit a request.
- Only pending requests can be edited.
- Non-pending requests must not be editable.

### Accepting requests

- Only users with the donor role can accept requests.
- Only pending requests can be accepted.
- A donor can have only one active accepted request at a time.
- A donor cannot donate again until three calendar months after their last donation.
- Acceptance must record `acceptedBy` and `acceptedAt`.
- Concurrent acceptance attempts must not assign the same request to multiple donors or reserve one donor for multiple requests.

### Completing requests

- Only the donor assigned to an accepted request can complete it.
- Completion must:
  - Change request status to `completed`.
  - Record `completedAt`.
  - Update the donor's `lastDonationAt`.
  - Clear the donor's `activeDonationRequestId`.
- These changes must happen atomically in a MongoDB transaction. If one update fails, neither update should persist.

### Cancelling requests

- The requester or an admin can cancel a request.
- Admins can cancel any request that has not been completed.
- Only pending or accepted requests can be cancelled.
- Cancelling an accepted request must clear the assigned donor's `activeDonationRequestId`.
- Cancellation must not update `lastDonationAt`.
- Cancellation and reservation cleanup must be atomic.

## 5. Donation module files

The module is located at:

`src/modules/donation-requests/`

Files:

- `donation-requests.controller.ts`
- `donation-requests.route.ts`
- `donation-requests.validation.ts`

The module is registered in:

`src/routes/index.ts`

The routes currently include:

- `POST /api/donation-requests`
- `GET /api/donation-requests`
- `GET /api/donation-requests/:id`
- `PATCH /api/donation-requests/:id`
- `PATCH /api/donation-requests/:id/accept`
- `PATCH /api/donation-requests/:id/complete`
- `PATCH /api/donation-requests/:id/cancel`

The route file was replaced with dedicated accept, complete, and cancel routes. The old generic status-update route was removed.

## 6. Current implementation state

### Validation

`donation-requests.validation.ts` contains schemas for:

- Creating a donation request.
- Updating a donation request.
- Listing donation requests with filters and pagination.

The old generic status-update validation schema was removed.

### Controller

`donation-requests.controller.ts` contains:

- `createDonationRequest`
- `listDonationRequests`
- `getDonationRequestById`
- `updateDonationRequest`
- `acceptDonationRequest`
- `completeDonationRequest`
- `cancelDonationRequest`

The three lifecycle operations use MongoDB sessions and transactions.

### Database

`src/config/database.ts` exports:

- `getMongoDatabase()`
- `getMongoClient()`
- `getDatabaseStatus()`
- `connectDatabase()`

The MongoDB client is used to start sessions for transactions.

### Donor eligibility

A helper named `addThreeCalendarMonths` calculates the next eligible donation date while handling month-end dates in UTC.

### Recent verification

The user reported that both commands passed after the pending-only request editing change:

```bash
npm run typecheck
npm run build
```

The user also reported successful typecheck after the donation routes were replaced.

These results do not by themselves prove that all lifecycle transaction logic is correct.

## 7. Review status

The donation lifecycle implementation has received a focused code review.

Reviewed operations:
- Creating donation requests.
- Listing and retrieving requests.
- Editing pending requests.
- Accepting requests with donor reservation and eligibility checks.
- Completing requests and updating donor donation history.
- Cancelling requests and releasing donor reservations.

Confirmed improvements:
- Request editing uses a conditional pending-status update.
- Acceptance uses conditional writes within a transaction.
- Acceptance distinguishes an existing active donation from a reservation conflict.
- Completion and cancellation protect donor reservation consistency.
- Legacy commented-out code has intentionally been retained.

Verification on 2026-12-20:
- `npm run typecheck` passed.
- `npm run build` passed.
- `git diff --check` passed.

Note: These checks do not replace runtime transaction testing.

## 8. Immediate next task

1. Update project documentation.
2. Review and commit the intended user-management and donation lifecycle changes.
3. Push the completed checkpoint.
4. Begin the Donor Search module.

## 10. Instructions for the next ChatGPT conversation

Read the project documentation and inspect the current Git state before making changes.

Continue with the Donor Search module after confirming the donation lifecycle checkpoint has been committed.

Do not restart completed modules or repeat unnecessary endpoint tests.