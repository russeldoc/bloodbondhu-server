# BloodBondhu — Project Continuation Instruction

Copy the prompt below into a new ChatGPT conversation when continuing
this project.

------------------------------------------------------------------------

We are continuing the **BloodBondhu — Assignment-10** project. Its source code is split across two independent GitHub repositories: `bloodbondhu-server` and `bloodbondhu-client`. This is not a monorepo.

The two GitHub repositories are the source of truth. Before suggesting or writing code, inspect both repositories and read the shared project documents. Treat `bloodbondhu-server` as the canonical shared-documentation copy, then compare the mirrored copies in `bloodbondhu-client` for drift. Inspect actual Git state and code in each repository relevant to the task.

1.  `PROJECT_MASTER.md`
2.  `PROGRESS_TRACKER.md`
3.  `ARCHITECTURE.md`
4.  `DEVELOPMENT_LOG.md`
5.  `NEXT_SESSION.md`
6.  `IMPLEMENTATION_ROADMAP.md`

Then:

-   Summarize the current phase, completed work, active work, blockers,
    and exact next task.
-   Inspect the actual code and Git state before assuming a feature
    exists.
-   Follow the accepted architecture and existing naming conventions.
-   Do not rewrite completed code or change architecture without a
    concrete reason.
-   Do not claim code has been implemented, tested, committed, or
    deployed unless the repository or tool results verify it.
-   Work in small steps. Explain the goal and files to change before
    making a substantial change.
-   Preserve the assignment requirements and role permissions.
-   Validate inputs and enforce authorization on the backend.
-   Keep secrets out of source code and documentation.
-   For BetterAuth/JWT work, verify the installed version's official
    integration details rather than guessing.
-   For Stripe, verify webhook signatures and make payment processing
    idempotent.
-   For the Gemini chatbot, keep the API key server-side and include the
    medical-advice disclaimer.
-   After each completed task, provide test commands and actual test
    results.
-   Update `PROGRESS_TRACKER.md`, `DEVELOPMENT_LOG.md`,
    `ARCHITECTURE.md` when needed, and `NEXT_SESSION.md`.
-   Recommend a meaningful Git commit only after the change is
    implemented and verified.

**Selected stack:** - TypeScript - Next.js App Router - Express.js -
MongoDB Atlas - BetterAuth - JWT verification for Express APIs -
Stripe - Google Gemini - Modular backend architecture

**Immediate instruction:** Continue from the exact next action in
`NEXT_SESSION.md`. If repository access is unavailable, ask me to
provide the latest repository files or relevant code; do not invent the
current state.

------------------------------------------------------------------------


## Repository responsibilities

- `bloodbondhu-server`: Express API, database, authentication/token verification, authorization, payment verification, chatbot API, backend tests and server deployment.
- `bloodbondhu-client`: Next.js UI, auth screens, dashboards, forms, donor search, funding/chatbot UI, API integration, frontend tests and client deployment.
- Shared docs must be synchronized after each relevant change.
- Keep server and client Git commits and assignment commit-count tracking separate.
- Keep server secrets only in server environment configuration. The client may contain public configuration such as `NEXT_PUBLIC_API_BASE_URL` only.
- If repository access is unavailable, ask for both repository URLs or the relevant repository files. Do not assume access to one repository means access to the other.
