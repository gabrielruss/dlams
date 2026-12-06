# DLAMS

Monorepo: `dlams-ui` (React/Vite), `dlams-fastapi` (FastAPI/PostgreSQL),
`dlams-deployment` (Docker Compose/Nginx).

Always read, at the start of a session:

1. [`DLAMS-PLAN.md`](./DLAMS-PLAN.md) — read "Where we left off" first, then
   current status, next steps, known issues, open questions, and the rules for
   keeping it up to date.
2. [`.github/copilot-instructions.md`](./.github/copilot-instructions.md) —
   coding conventions, verified commands, and workflow.

Read when the work needs it:

- [`docs/architecture.md`](./docs/architecture.md) — how the system is put
  together now: components, auth and access model, data model, API surface,
  stack, and deployment. Read it before a structural change, or to find
  where something lives.
- [`docs/decisions.md`](./docs/decisions.md) — why things are the way they
  are. Read it before changing a rule or a design, or when asked why.
- [`dlams-deployment/README.md`](./dlams-deployment/README.md) — how to run
  the app locally. Read it before starting the app or the dev stack.
- `.private/ops-notes.md` (below) — before work on production, deployment,
  or the Pi.
- `docs/archive/` and `.private/ops-notes-history.md` — history only, and
  may be stale. Read them only when asked about the past, or when a current
  doc points there.

Rules that are easy to miss:

- **This repository is public.** Never put secrets, credentials, or
  infrastructure layout in tracked files. Operational and security notes live
  in `.private/ops-notes.md` (git-ignored; when the work needs it, read it if
  it exists, and ask the owner if it does not). In a git worktree, `.private` is a symlink to the
  main checkout's copy. If it is missing, the main checkout is the first entry
  of `git worktree list`; read `.private/ops-notes.md` there.
- The owner commits and pushes everything themselves. Leave changes in the
  working tree and do not offer to commit. A push to `main` deploys to
  production.
- Ask before installing packages or changing styling. When a shadcn component
  is needed, give the owner the install command and wait; do not run the CLI
  or write the component file yourself. Ask before editing a file the shadcn
  CLI generated in `dlams-ui/src/components/ui/`; if the owner agrees, make the
  smallest edit and add it to the list of local edits in
  `.github/copilot-instructions.md`.
- Do not claim a check passed unless it was run.
- When a change introduces or changes a code pattern, search the codebase for
  existing code that follows the old pattern and report each place to the
  owner. Do not update those places without asking.
