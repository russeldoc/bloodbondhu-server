# BloodBondhu — Next Session Checkpoint

> This file is the handoff note for the next development session. Update
> it before ending every work session.

## Current snapshot

-   **Project:** BloodBondhu — Assignment-10
-   **Date:** 2026-12-18
-   **Implementation status:** Planning only; no backend code has been
    verified.
-   **Current phase:** Phase 0 --- repository and project setup
-   **Next milestone:** Phase 1 --- backend foundation
-   **Selected stack:** TypeScript, Express.js, MongoDB Atlas,
    BetterAuth + JWT, Stripe, Google Gemini.

## What has been decided

-   Build backend first.
-   Use a feature-based modular Express architecture.
-   Use MongoDB Atlas and Mongoose (proposed).
-   Use Zod for validation (proposed).
-   Use BetterAuth as the authentication authority.
-   Verify the exact BetterAuth JWT integration before writing Express
    verification middleware.
-   Use Stripe for payments.
-   Use Gemini for the blood donation chatbot.
-   Maintain project documentation in the repository.

## Immediate next actions

1. Create or open the GitHub repository `bloodbondhu-server`.
2. Create or open the separate GitHub repository `bloodbondhu-client`.
3. Add the shared project documentation to the root of both repositories and keep the copies synchronized.
4. Record both actual GitHub URLs in `PROJECT_MASTER.md`.
2.  Add all project documentation files from this documentation pack.
3.  Review `PROJECT_MASTER.md`, `ARCHITECTURE.md`, and
    `IMPLEMENTATION_ROADMAP.md`.
5. Clone `bloodbondhu-server` and initialize the backend directly at its repository root; do not create a nested `server/` folder.
5.  Initialize Node.js and TypeScript.
6.  Install Express and foundation dependencies.
7.  Create environment configuration and `.env.example`.
8.  Configure MongoDB Atlas connection.
9.  Create the modular folder structure.
10. Add health-check endpoint and centralized error handling.
11. Run the server and verify database connectivity.
12. Update `PROGRESS_TRACKER.md`, `DEVELOPMENT_LOG.md`, and this file
    with actual results.

## Files expected in the repository

-   `PROJECT_MASTER.md`
-   `PROGRESS_TRACKER.md`
-   `ARCHITECTURE.md`
-   `DEVELOPMENT_LOG.md`
-   `NEXT_SESSION.md`
-   `IMPLEMENTATION_ROADMAP.md`
-   `PROJECT_CONTINUATION_INSTRUCTION.md`

## What is not done

-   Backend initialization.
-   MongoDB connection.
-   BetterAuth configuration.
-   JWT verification.
-   Any API module.
-   Frontend implementation.
-   Payment integration.
-   Chatbot integration.
-   Testing and deployment.

Do not describe any of these as complete until verified.

## Session-end update checklist

Before finishing the next session: - \[ \] Record the exact branch and
latest commit hash. - \[ \] List files created or modified. - \[ \]
Record commands run and whether they succeeded. - \[ \] Record tests run
and their results. - \[ \] Update completed/in-progress/blocked items in
`PROGRESS_TRACKER.md`. - \[ \] Add important decisions and fixes to
`DEVELOPMENT_LOG.md`. - \[ \] Write one precise next action in this
file.


## Two-repository reminder

- `bloodbondhu-server`: backend source, server `.env.example`, backend README and server deployment.
- `bloodbondhu-client`: frontend source, client `.env.example`, client README and frontend deployment.
- Keep shared documentation synchronized in both repositories.
- Track server and client branches, commit hashes, tests, and assignment commit counts independently.
