# BloodBondhu — Project Documentation System

## 1. Two-repository layout

BloodBondhu uses two separate GitHub repositories.

**`bloodbondhu-server`**
```text
bloodbondhu-server/
├── src/
├── tests/
├── .env.example
├── PROJECT_MASTER.md
├── PROGRESS_TRACKER.md
├── ARCHITECTURE.md
├── DEVELOPMENT_LOG.md
├── NEXT_SESSION.md
├── IMPLEMENTATION_ROADMAP.md
├── PROJECT_CONTINUATION_INSTRUCTION.md
├── README_DOCUMENTATION_SYSTEM.md
├── README.md
└── .gitignore
```

**`bloodbondhu-client`**
```text
bloodbondhu-client/
├── src/
├── public/
├── .env.example
├── PROJECT_MASTER.md
├── PROGRESS_TRACKER.md
├── ARCHITECTURE.md
├── DEVELOPMENT_LOG.md
├── NEXT_SESSION.md
├── IMPLEMENTATION_ROADMAP.md
├── PROJECT_CONTINUATION_INSTRUCTION.md
├── README_DOCUMENTATION_SYSTEM.md
├── README.md
└── .gitignore
```

The source code is not shared between repositories. Shared Markdown documents are mirrored in both roots. Treat the shared docs in `bloodbondhu-server` as canonical and copy every shared-doc change into `bloodbondhu-client` in the same update. Each repository's `README.md` should be repository-specific: server README describes API setup/deployment; client README describes Next.js setup/deployment. Both README files should link to the other repository.

## 2. What each document does

Place these files at the root of the GitHub repository so they are easy
to find:

``` text
blood-donation-application/
├── docs/
│   └── (optional diagrams, API examples, screenshots)
├── server/
├── client/
├── PROJECT_MASTER.md
├── PROGRESS_TRACKER.md
├── ARCHITECTURE.md
├── DEVELOPMENT_LOG.md
├── NEXT_SESSION.md
├── IMPLEMENTATION_ROADMAP.md
├── PROJECT_CONTINUATION_INSTRUCTION.md
├── README.md
└── .gitignore
```

If the frontend and backend are in separate repositories, keep a copy of
the relevant project documentation in each repository, or maintain one
dedicated project repository for shared documentation and link it from
both.

## 2. What each document does

  ---------------------------------------------------------------------------
  File                                    Question it answers
  --------------------------------------- -----------------------------------
  `PROJECT_MASTER.md`                     What are we building and what does
                                          the assignment require?

  `PROGRESS_TRACKER.md`                   What is done, in progress, blocked,
                                          or pending?

  `ARCHITECTURE.md`                       How is the system designed and what
                                          contracts/decisions are accepted?

  `DEVELOPMENT_LOG.md`                    What changed, why, and what did we
                                          learn?

  `NEXT_SESSION.md`                       What exact task should happen next?

  `IMPLEMENTATION_ROADMAP.md`             What are all phases and their
                                          completion criteria?

  `PROJECT_CONTINUATION_INSTRUCTION.md`   How do we brief ChatGPT in a new
                                          conversation?
  ---------------------------------------------------------------------------

## 3. How to add the files to GitHub

Clone both repositories into sibling folders on your computer:

```bash
git clone <YOUR_BLOODBONDHU_SERVER_REPOSITORY_URL>
git clone <YOUR_BLOODBONDHU_CLIENT_REPOSITORY_URL>
```

Copy the shared Markdown documents into the root of **both** cloned repositories. Keep application source code separate.

### Commit documentation in the server repository

```bash
cd bloodbondhu-server
git add *.md
git commit -m "docs: add BloodBondhu project memory and roadmap"
git push
```

### Commit the same documentation in the client repository

```bash
cd ../bloodbondhu-client
git add *.md
git commit -m "docs: add shared BloodBondhu project documentation"
git push
```

Replace placeholder repository URLs with the real URLs from GitHub. Never put server secrets in either repository.

## 4. How this prevents context loss

### Option A --- GitHub website

1.  Open your GitHub repository.
2.  Click **Add file → Create new file**.
3.  Enter the filename, for example `PROJECT_MASTER.md`.
4.  Paste the content from the corresponding file in this pack.
5.  Add a commit message such as `docs: add project master document`.
6.  Commit the file.
7.  Repeat for the remaining files.

### Option B --- Local Git repository

1.  Download and extract the documentation pack.
2.  Copy the Markdown files into the root of your cloned project
    repository.
3.  Open a terminal in the repository.
4.  Check the files with `git status`.
5.  Stage and commit them.

``` bash
git add PROJECT_MASTER.md PROGRESS_TRACKER.md ARCHITECTURE.md DEVELOPMENT_LOG.md NEXT_SESSION.md IMPLEMENTATION_ROADMAP.md PROJECT_CONTINUATION_INSTRUCTION.md README_DOCUMENTATION_SYSTEM.md

git commit -m "docs: add project memory and implementation roadmap"

git push
```

## 4. How this prevents context loss

A long chat is not a reliable project database. The documentation files
externalize the important information:

-   The master document preserves scope and requirements.
-   The architecture document preserves technical decisions and API
    contracts.
-   The tracker preserves completion state.
-   The development log preserves the reasoning behind changes.
-   The next-session checkpoint preserves the immediate handoff.
-   The roadmap preserves the overall implementation sequence.

When a conversation becomes long, or you open a new conversation, read
the repository documents first. This reconstructs the project state
without relying on the model remembering every earlier message.

## 5. Rules for keeping the system accurate

-   Update the tracker immediately after verifying a task.
-   Update the log when a meaningful implementation or decision occurs.
-   Update architecture when schemas, permissions, APIs, or dependencies
    change.
-   Update the checkpoint at the end of every work session.
-   Keep the checkpoint short and action-oriented.
-   Never mark a feature complete just because code was generated.
-   Use Git history to verify commits and recover earlier changes.
-   Do not store passwords, API keys, tokens, database URIs, or private
    user data in Markdown files.

## 6. Recommended end-of-session handoff

At the end of a work session, ask the assistant to: 1. List files
changed. 2. List commands and tests run, with actual results. 3.
Identify incomplete work and blockers. 4. Update the progress tracker.
5. Append the development log. 6. Update architecture if needed. 7.
Rewrite `NEXT_SESSION.md` with the exact next task. 8. Suggest a commit
message.

## 7. Important limitation

Documentation reduces context loss; it does not automatically inspect or
synchronize your repository. In a new ChatGPT conversation, provide
repository access or upload/paste the latest documentation and relevant
code. Always verify the actual code and Git state before continuing.


## Independent repository workflow and assignment commit counts

- Backend implementation commits belong only in `bloodbondhu-server`.
- Frontend implementation commits belong only in `bloodbondhu-client`.
- Count the minimum 12 meaningful server commits from the server repository's Git history.
- Count the minimum 20 meaningful client commits from the client repository's Git history.
- A documentation synchronization commit is useful, but do not count it as an implementation commit unless it genuinely represents meaningful assignment implementation work.
- When an API contract changes, update `ARCHITECTURE.md` in both repositories and adjust client API types/integration as needed.
- At session end, update the shared tracker/log/checkpoint in the canonical server copy and mirror those changes to the client repository.
