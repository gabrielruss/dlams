# DLAMS decisions

Dated record of decisions and their reasons. Newest first within each group.
An entry marked **Superseded** is kept for history only; the entry that
replaces it is named. Proposals and open questions live in
[`DLAMS-PLAN.md`](../DLAMS-PLAN.md), not here.

## Repository and delivery

### UI code is grouped by feature — 2026-11-13
- Each feature, and each collection type, keeps its components, hooks,
  API modules, types, and schemas in `src/features/<feature>/`. Shared
  code lives in `components/`, `hooks/`, `lib/`, and `types/`, and never
  imports a feature; features do not import each other; `src/app/`
  composes them. Layout and steps are plan item 6g.
- Reason: about seven collection types are expected. Grouped by file type,
  each type would be spread across five folders and each folder would
  list seven types; grouped by feature, adding a type is one folder. Both
  layouts are three folders deep. Follows Bulletproof React's project
  structure and import rules; Feature-Sliced Design gives the same
  import rule; the React docs suggest at most three or four nested
  folders.
- Chosen over `lib/api/video-games/` plus `types/videoGames.ts` (grouped by
  file type), and over keeping feature folders under `components/`, which
  reads as if API code were components.

### The deploy waits for CI — 2026-11-11
- `deploy.yml` runs on `workflow_run` after CI completes, and only when that
  run succeeded, was a push (not a pull request), and came from this
  repository, so a fork's pull request on a branch named `main` cannot
  start it on the Pi's runner.
- Chosen over moving the deploy job into `ci.yml` with `needs`: the two
  workflows stay separate files, as before.
- Not done: deploying the exact commit CI passed. The job still runs `git
  pull origin main` (see Known issues in the plan).
- **Supersedes** the deploy not waiting for CI (Known issues since
  2026-10-26).

### Pages load on demand — 2026-11-11
- `App.tsx` loads each page with `React.lazy`, which cleared Vite's
  large-chunk warning (one 803 kB file became chunks of at most 315 kB)
  and keeps the collection workspace off the login and share pages.
  Chosen over `manualChunks`, which would only split the same download
  into files.

### The demo lives in the production app, on the main domain — 2026-10-17
- Visitors use the real app at its main domain, not a separate demo site or
  subdomain. They sign in as `demo-user`, which holds the `demo` role and is
  GET-only at the API, so it cannot change anything. This answers the earlier
  open question about the demo URL.
- **Revised 2026-10-29:** visitors no longer sign in as `demo-user`; "Try the
  demo" gives each one a temporary `sandbox` copy of it (see "Demo sessions").
- The domain is not written in tracked files (public repository). **Revised
  2026-10-27:** the production domain is named in `dlams-deployment/nginx.conf`
  and will be linked from the README as the live demo link, so it is public by
  design. What stays out of tracked files is anything else about the host: IP
  addresses, paths, the network layout, and credentials.

### Sharing UI and browser-local demo editing come first after launch — 2026-10-27
- With the portfolio milestone complete, the first follow-ups are the sharing
  screen (an owner can share a collection by username) and browser-local demo
  editing (a demo visitor can edit in their own browser, never at the API). The
  owner considers both critical missing features.
- Search was added to the roadmap on 2026-10-28. **Reordered 2026-10-29
  (owner):** browser-local demo editing comes first, right after the backup
  restore test, then the sharing UI, then search.
- **Supersedes** the 2026-10-14 decision to move them after the milestone,
  which is now reached. The deferred API upgrades, off-device backups, and
  further item types stay deferred.

### Ruff lints and formats the backend — 2026-10-30
- Ruff (pinned in `dlams-fastapi/requirements-dev.txt`, so the production
  image does not install it) replaces nothing: there was no backend linter or
  formatter. Rules: Ruff's defaults plus import sorting, bugbear, and
  pyupgrade. `UP042` (`StrEnum`) is off because it changes how the role and
  access enums print; `Depends` and `Query` are allowed as argument defaults,
  the FastAPI pattern.
- The whole backend was reformatted once, in a change with nothing else in it.
  CI fails on a lint error or unformatted file. A Claude Code hook formats
  each `.py` file Claude edits; it does not apply lint fixes, so an import
  added before its use is not removed mid-edit.
- Type checking stays with Pylance (Pyright, `basic`) in the editor; no mypy.

### No screenshots in the README — 2026-10-27
- The README links the live demo instead of showing screenshots. The owner does
  not want to maintain images that drift from the app, and a visitor can open
  the real thing in one click.
- **Supersedes** the "README with screenshots" in the 2026-10-14 portfolio
  checkpoint below.

### Database backups stay on the host — 2026-10-15
- A nightly `pg_dump` (`dlams-deployment/scripts/backup-db.sh`, 03:15, 14 days
  kept) protects against a bad migration or an accidental delete. It is not
  copied off the Pi.
- Decision: accept the Pi as a single point of failure for now. An off-device
  copy (pulling from the owner's Mac, pushing from the Pi, or cloud storage)
  is deferred, not rejected; the script already supports a push destination.
- Reason: the data is a small, single-owner collection that can be re-entered,
  and the extra moving part was not worth it yet.

### Portfolio-ready checkpoint before further features — 2026-10-14
- The next goal is a state the owner can link from a portfolio site and show
  to potential employers, reached as soon as possible. It is defined in
  `DLAMS-PLAN.md` ("Milestone: portfolio-ready") and reorders "Next up":
  deploy and demo provisioning, demo sign-in, a mobile-friendly styling pass,
  CI and light tests, and a README with screenshots come first.
- Grant management UI, browser-local demo editing, and further item types move
  after the milestone. They are real features, but a visitor signed in as the
  demo user cannot see the owner-only grants screen, and local editing and a
  second item type cost more than the milestone needs.
- Reason: the owner is actively applying for jobs. A live, working,
  well-presented demo plus visible engineering practice (CI, tests, docs)
  does more for that than additional features.
- The deferred API dependency upgrades and automated backups stay deferred.

### Old per-repo repositories stay, private — 2026-10-12
- The three pre-monorepo repositories are not being deleted. They were made
  private and their runners and local checkouts were removed; the remaining
  step, deleting them, is won't do.
- Reason: owner's choice. Their history still contains a committed `.env`
  whose `SECRET_KEY` has been rotated, so it no longer signs sessions.

### Defer API dependency upgrades — 2026-10-12
- `pip-audit` reports 27 advisories in 10 API packages; none appear reachable
  given how the app uses them (HS256-only JWTs, no forms, uploads, or static
  serving from the API). The UI audit is clean.
- Upgrading and replacing `python-jose` are deferred, not rejected. Closing
  the Starlette advisories needs a FastAPI upgrade, so it is its own change.
- Reason: no reachable exposure, and the larger upgrade should not land
  alongside feature work.

### Monorepo, one deploy workflow — 2026-10-09
- One `dlams` repository replaces `dlams-ui`, `dlams-fastapi`, and
  `dlams-deployment`. The three folder names are kept so Compose build
  contexts, README links, and the Compose project name (and its volumes) do
  not change.
- History was preserved by rewriting each repo into its subfolder. Local
  environment files, `.DS_Store` files, and per-repo `.github` folders were
  left out of the rewritten history; commits that only touched those became
  empty and were dropped (68 old commits became 50).
- One workflow pulls once on the host and rebuilds `api`, `ui`, and `nginx`
  on every push to `main`. Path-filtered partial rebuilds were not chosen for
  simplicity.
- Consequence: production Compose reads `SECRET_KEY` from an untracked
  `dlams-deployment/.env` and fails clearly if it is missing.

### Public repository, private operations notes — 2026-10-09
- The repository stays public. Tracked files must not contain secrets,
  infrastructure layout, or security follow-ups; those live in the git-ignored
  `.private/ops-notes.md`.
- Consequence: the plan and this file describe behavior and intent, not
  hosts, paths, or credentials. Content already pushed remains in git history.

### UI served through the UI container — 2026-10-09
- Nginx proxies `/` to the `ui` service (port 3000) instead of sharing a
  `ui_build` volume. A named volume is filled from the image only once, so
  rebuilt UI images never reached users. Verified in production: served assets
  now match the built image.

### Two isolated development modes, plus hybrid — 2026-10-03, 2026-10-06
- Development uses `dlams-deployment/docker-compose.dev.yml` under its own
  project name and database volume, separate from production.
- Vite proxies `/api` to the API and strips the prefix, so the browser stays
  same-origin and CORS is not enabled broadly. Modes: UI and API on the host,
  UI and API in Docker, or API in Docker with the UI on the host
  (`npm run dev:hybrid`).

## Accounts and access

### Sharing by link, and seven-day demo sandboxes — 2026-10-30
Built 2026-10-30, deployed 2026-10-31: share links, the link page, and
seven-day sandboxes. Build steps are item 8 in `DLAMS-PLAN.md`.
- **Read-only links only, to start** (owner, same day). Sharing with a user
  by username has an API (grants) but no screen; a People section was built
  and removed before it shipped, to start simple and to avoid the username
  lookup questions (whether a failed lookup reveals which accounts exist).
  A collection can have up to 5 links, each named when it is created, so one
  person's link can be ended without breaking the others. Link access is
  always read-only. A link is ended by deleting it: "Delete link", then a
  confirm button labeled "Don't Look At My Stuff"; there is no on/off switch. The token is random
  (128 bits). Links are deleted with their collection.
- **A Share button** on the selected collection's heading, shown only to its
  owner, opens a drawer for that collection: read-only links first (a "Create
  read-only link" button with an inline name field, then each link with a
  copy button and a delete button, confirmed inline. Sandboxes get
  the same drawer. A separate
  page was considered and rejected: sharing one collection is a small task,
  and forms already open in drawers.
- **The link page** needs no account and shows a single read-only collection:
  the sidebar holds only that collection's name, type, and counts, with no
  buttons and no sharing controls. A message says the view is read-only. A
  deleted link says only that it is no longer active. Link pages are
  rate-limited, not indexed by search engines, and do not pass the URL on as
  a referrer. The page is its own small component that renders the existing
  console and game lists with writing off; it sits outside the sign-in check.
  Link access is one public route that looks the token up; it is not an
  access level in the permission code.
- **Read-only first.** A People section, owners inviting people, and
  contributor (edit) access for shared users are later ideas; the link page's message changes if they
  ship. Reviving edit access would reverse "All sharing is read-only".
- **Sandboxes last 7 days** from creation, then are deleted, full stop. At
  most 10 exist. When a new demo needs a slot, the oldest sandbox whose
  30-minute session is over and that has no links is deleted; failing that,
  the oldest whose session is over (its links stop working); if all 10 are
  mid-session, the demo is busy. Signing out no longer deletes a sandbox, and
  nobody can sign back into one, so after its session it is frozen and only
  its links still show it. The demo notice says so.
- **Sandboxes share by link only,** never with real users, and no one shares
  with them.
- **Cut to keep the code simple** (owner, same day): a "keep this account"
  resume link (a second, password-less way to sign in; deferred), "last
  opened" on links, and ranking sandboxes by recent link views. A "keep in my
  sidebar" option for link viewers was rejected as too complicated.
- Reason: the owner wants sharing to be a nice experience for real users, and
  the demo to run the same code with temporary data, so a visitor can share a
  link that still works the next day. The owner prefers fewer features over
  messy code.
- **Revises** "Demo sessions" (below): the 30-minute lifetime, deletion on
  sign-out, and the 503 at 10 sandboxes change. **Replaces** the on-hold demo
  sharing walkthrough (plan item 10).

### Demo sessions: a temporary sandbox account per visitor — 2026-10-29
- "Try the demo" calls `POST /demo-sessions`, which needs no sign-in. It
  deletes expired sandboxes, refuses with 503 when 10 are active, copies the
  `demo-user` template (the oldest active `template` account) into a new account
  with the `sandbox` role, a random username, and a random password nobody
  knows, and sets the normal 30-minute session cookie
  (`dlams-fastapi/app/auth/sandbox.py`).
- A sandbox changes its own copy freely, up to 3 collections and 30 consoles
  and games in total (the copied ones count). It cannot share, no one can
  share with it, and an admin cannot change its role. It cannot touch the
  template, because writes need ownership.
- A sandbox lasts one session (30 minutes). It is deleted on sign-out, or by
  the next "Try the demo" click after it expires, so no scheduled job is
  needed. **Revised 2026-10-30:** it now stays 7 days and sign-out keeps it
  (see "Sharing by link, and seven-day demo sandboxes"). Deletion removes games, consoles, collections, labels, and then the
  user, because consoles and games reference labels with `RESTRICT`.
- The template is maintained by hand (its role is renamed `template`, below).
  Its password is no longer public: the `VITE_DEMO_*` build variables and the
  `DEMO_PASSWORD` secret were removed.
- Reason: the owner wanted visitors to really use the app without lasting
  writes to the Pi's database. The caps bound demo data to a few hundred small
  rows. One shared demo account reset every hour was rejected: visitors would
  overwrite each other, and anything typed would stay on the linked page until
  the reset.
- **Supersedes** browser-local demo editing (same day, below) and the public
  demo credentials in "Demo behavior" (2026-10-02). It is the one exception to
  invite-only registration (2026-10-09): sandbox accounts are created without
  an invitation, and a visitor never chooses the name or role.
- Later: an admin button to wipe all sandbox accounts. **Replaced 2026-10-31** by
  admin user deletion in the UI (plan item 9a).

### Admins reset passwords through the API; no screen yet — 2026-10-29
- `PUT /admin/users/{id}/password` sets a new password (6 to 30 characters,
  like registration). An admin may reset a regular or template account and
  their own, never another admin's and never a sandbox's. There is no UI;
  the admin calls it from the browser console.
- Reason: the template's password was public and the template is no longer
  read-only, so it had to be changed, and there was no way to change any
  password. A command run on the Pi was considered; the owner chose an API
  endpoint.
- A reset does not end existing sessions (they expire within 30 minutes).
  Deactivating the account first ends them.
- Not done: deleting a user. That still waits on the open question in the
  plan about what happens to the user's data.

### The `demo` role is renamed `template` — 2026-10-29
- With demo sessions, nobody signs into the read-only account any more; it is
  the template each sandbox is copied from, so its role is now `template`.
  The visitor's temporary account is the `sandbox`. Migration `f4c2e8a7b913`
  renames existing `demo` rows. The admin button reads "Make template". The
  username `demo-user` is data and stays.
- Only an admin switches an account between `user` and `template`.
- **The read-only rule is removed** (owner, same day). Visitors no longer sign
  into the template, so only its owner does, and the owner can now edit it
  directly instead of switching it to `user` and back. The cost is that the
  template's password now guards what every visitor sees, so it must be
  private: the old public password has to be changed before this is deployed.
  **Supersedes** the GET-only rule in "Demo accounts: an admin-assigned role,
  GET-only at the API" (2026-10-14).

### Superseded: Browser-local demo editing — 2026-10-29
- **Superseded** the same day by "Demo sessions: a temporary sandbox account
  per visitor". Never deployed. It was built twice, first as a list of changes
  laid over the API data and then as a stand-in API over a `localStorage`
  copy, and removed in favor of a real, private copy on the server.

### All sharing is read-only — 2026-10-16
- Sharing a collection gives another user read access and nothing else. There
  is no `edit` or `demo` grant: the collection owner is the only user who ever
  writes to it. A grant is just "this user can read this collection".
- Demo behavior now comes only from the `demo` account role (see "Demo
  accounts: an admin-assigned role, GET-only at the API"), so the `demo` grant
  mode was redundant and is removed with `edit`.
- Reason: collaborative editing was costing more complexity than it earned (a
  second write path, mode management, more test cases, a grants screen with a
  mode control), and it blocked simpler ownership of related data such as
  console labels.
- Consequences: the "update a grant" endpoint and the `mode` column go away.
  The grants screen becomes a "Shared with" list: add a username, remove a
  user. A demo account's sharing form needs no special case.
- **Supersedes** the grant modes in "Collection ownership and grants"
  (2026-10-04) and resolves the open question about the `demo` grant mode.
  Admins still have no implicit access to collections they do not own.

### Demo accounts: an admin-assigned role, GET-only at the API — 2026-10-14
- **Superseded 2026-10-29:** the role is now `template` and is no longer
  read-only (see "The `demo` role is renamed `template`").
- A demo account is a user whose role is `demo` (alongside `user` and
  `admin`). Only an admin can set it, from admin user management, by changing
  an existing account's role between `user` and `demo`. No invitation
  produces one, nothing creates one directly, and the API never sets or
  clears `admin` this way. Other users never see the option.
- Demo content is entered by hand: register the account as an ordinary user
  from an invitation, add the collection and items through the normal UI,
  then switch the role to `demo`. Switching back to `user` allows editing the
  content later. A seed script was considered and deferred as too much for
  now.
- In the sharing area a demo account can only grant read-only access, so the
  access-mode control is not shown to it at all (no greyed-out option and no
  helper text).
- A demo account is read-only at the API: any request from it other than
  `GET`, `HEAD`, or `OPTIONS` returns 403, including creating collections.
  The check lives once, in `get_current_user`. Login, logout, and register do
  not use it, so there are no named exceptions.
- A demo account owns its demo collection, so the owner-scoped sharing screen
  can show real grants. Visitors will eventually use the app as if it were a
  full account, but their edits are saved only in their browser and never
  reach the API. That is the difference from a `view-only` grant.
- Reason: demo credentials are public, so the API must give them no write
  path at all, not just no write path into one collection.
- **Supersedes** parts of "Collection ownership and grants" (2026-10-04): the
  global `demo` role dropped then returns with a different meaning
  (admin-created, GET-only), and the demo collection is owned by the demo
  account instead of being a main-account collection with a `demo` grant. The
  `demo` grant mode is now redundant; whether to remove it is an open
  question in the plan. Built 2026-10-15 (role, admin switch, and the API
  check); deployed 2026-10-17.

### Admins can deactivate a user; delete is deferred — 2026-10-12
- Admin user management deactivates and reactivates accounts. A deactivated
  user cannot log in or use an existing session; their account, collections,
  and grants stay intact. Deleting a user is deferred, not rejected.
- **Revised 2026-10-31 (owner):** deleting a user from the admin UI is now
  planned (plan item 9a); its data policy is still to be decided first.
- Reason: deletion needs a policy for the user's data (see below) and
  production has no backups, so a hard delete would be irreversible.
- Deactivation needs a new `users` column, a forward migration, and an active
  check at login and in `get_current_user`.
- Facts that constrain a future delete: `collections.owner_id` and
  `collection_grants.user_id` cascade from users, but consoles and games
  reference console labels with `RESTRICT`, and
  `registration_invitations.created_by_id` is `RESTRICT`, so a naive delete of
  a user with data or issued invitations fails at the database. The API also
  has no collection delete endpoint yet.
- **Supersedes** "Admins can deactivate or delete a user" (same day), which
  superseded "deactivate, not delete" (same day).

### Superseded: Admins can deactivate or delete a user — 2026-10-12
- Replaced the same day by "deactivate; delete is deferred".

### Superseded: Removing a user's access means deactivating, not deleting — 2026-10-12
- **Superseded** the same day by "Admins can deactivate a user; delete is deferred".
- Admin user management deactivates an account instead of deleting it. A
  deactivated user cannot log in or use an existing session, but their
  account, collections, and grants stay intact and the action is reversible.
- Reason: deleting a user forces decisions about what happens to their
  collections and grants. Authentication already looks the user up on every
  request, so a deactivation flag takes effect immediately.
- Consequence: needs a new column on `users` and a forward migration, plus an
  active check in `get_current_user` and at login. Not built yet.

### Invites, grants, and user management are separate features — 2026-10-12
- An invitation only creates an account (always role `user`). It never
  carries a collection grant. Invites stay admin-only.
- Reason: invites are an admin action, while grants are an owner action and
  admin has no implicit access to collections it does not own. Combining them
  would let an admin hand out access to collections it does not own.
- UI: the invite form opens in a drawer from a link beneath the username in
  the left sidebar. Collection grants get their own full-page, table-based
  screen, scoped to the owner (not admin-only). Admins get a separate
  user-management screen so a user's access can be removed from the UI rather
  than the database.

### Invite-only registration — 2026-10-09
- **Supersedes** "keep public registration" (2026-10-04).
- Exception since 2026-10-29: temporary `sandbox` demo accounts (see "Demo
  sessions").
- Registration requires an admin-issued, single-use invitation. Tokens are
  random, stored as SHA-256 hashes, expire after seven days, and are consumed
  in the same transaction that creates the account. New accounts always get
  the `user` role.
- The first admin is created by an operator-run command inside the API
  environment. Production cookies are `Secure`.
- Reason: public self-service signup was unnecessary for a single-owner app.

### Collection ownership and grants — 2026-10-04
- Global roles are `user` and `admin`. `admin` is for app-wide user
  management and grants no implicit access to other users' collections.
- Any user may own multiple collections. Per collection and user there is
  one grant mode: `edit`, `view-only`, or `demo`.
- `edit` allows persistent writes; `view-only` allows reads; `demo` allows
  reads and, later, browser-local edits only. The API denies writes for
  `view-only` and `demo`.
- The owner's main account owns both a private collection and a separate
  curated demo collection; a `demo-user` account receives a `demo` grant to
  the demo collection only.
- **Supersedes** a global `demo` role (2026-10-04) and the earlier
  owner-only-write roadmap. `demo` is a property of a grant, not of an
  account.
- **Partly superseded 2026-10-14** by "Demo accounts: an admin-assigned role,
  GET-only at the API": a `demo` role returns, and the demo account owns the
  demo collection.
- **Superseded 2026-10-16** by "All sharing is read-only": the `edit`,
  `view-only`, and `demo` grant modes no longer exist.

### Demo behavior — 2026-10-02
- **Partly superseded 2026-10-29** by "Demo sessions: a temporary sandbox
  account per visitor": demo credentials are no longer public, and visitors
  edit a server-side copy instead of a browser-local one.
- Demo credentials are public and carry no authority; server-side
  authorization alone protects persistent writes.
- Demo visitors may eventually edit a browser-local copy that survives
  refresh and can be reset to the source collection. Those edits must never
  become database writes.

## Domain model

### Wishlist is a status, not a tag — 2026-12-04
- An item the owner wants but does not own is marked by a status on the
  item, in the collection it would join; each collection has its own
  wishlist. Tags (plan item 18) are for labels the app only searches and
  filters by.
- Reason: a wanted item behaves differently from an owned one: it should
  not count as owned, should not show on a share link as owned, and some
  fields (a game's condition) do not apply until it is owned. As a tag,
  every one of those places would need a special case for one tag name.
- Chosen over one global wishlist (the owner knows which collection a
  wanted item belongs to) and over a separate wishlist collection per
  type (getting an item would mean deleting and re-adding it until items
  can move between collections).

### Console labels belong to the owner; items belong to collections — 2026-10-16
- A console label (a platform name such as `Xbox 360`) belongs to a user, the
  owner of the collections that use it, and is reused across that user's
  collections. Names are unique per user ignoring case, enforced by a database
  index, and matched ignoring case and surrounding spaces.
- Consoles and games each have their own `collection_id`, and both require a
  console label. Owner-scoped labels are safe because only owners write (see
  "All sharing is read-only"), so no other user can attach to or change a
  label.
- Console and game forms share one searchable dropdown of the signed-in
  user's labels (the shadcn Combobox, installed by the owner on 2026-10-16;
  it added `@base-ui/react` and `radix-ui`). It is labeled "Console label" on
  console forms and "Console" on game forms. It only selects from a list, so
  whenever what you type matches no label exactly it also offers an
  `Add "name"` row, the "creatable" pattern in Base UI's docs. A collection
  with no consoles, such as "Games to sell", can still hold games for any
  platform.
- Changing only the capitalization of a console's label renames the label
  (2026-10-17); before, the matching label was found and the change ignored.
  The rename applies to every console and game that uses the label.
- A label is deleted only when no console and no game, in any of the owner's
  collections, uses it. Deleting or relabelling the last console no longer
  fails while games use its label.
- The label list is per user (`GET /console-labels`), not per collection. A
  console's game count is the number of games with its label across all of the
  owner's collections (changed 2026-10-17; it counted only its own collection),
  so every console with that label shows the same number.
  **Removed 2026-10-30** (owner): consoles no longer carry a game count in
  the API or the UI; per-item numbers mixed an inventory list with
  statistics. A stats area is a later roadmap item (plan item 10c). The
  same day, a split count ("1 game here, 2 in other collections", the other
  number for the owner only) was built and then removed with it.
- Deferred, not rejected: a rename-label action (the link from items to
  labels is a real foreign key, so a rename would update every item), and a
  small screen to manage labels.
- Migration `b8e1d6a42c07` drops and recreates the grants, labels, consoles,
  and games tables, deleting any rows in them. The owner confirmed there was
  no data worth keeping, and a database backup is the safety net.
- **Supersedes** from "Video-game rules" (2026-10-05): labels are scoped per
  collection, a console must exist before a game, and the last console cannot
  be deleted or relabelled while games use its label. It also replaces three
  same-day versions (console optional; console required but per-collection
  labels; labels per collection with inline create) that were tried in the dev
  stack and dropped.

### One counts endpoint for every collection type — 2026-12-02
- `GET /collections/item-counts` returns each collection's count per item
  type, through the per-type registry. It replaces
  `/collections/video-game-stats`, which is deleted in a later merge so
  that tabs already open keep working.
- Reason: about seven types are expected; a stats endpoint per type would
  add an endpoint and a branch in the delete confirm each time.

### Request schemas trim and check text — 2026-12-02
- `RequiredText` and `BlankToNone` in `app/schemas.py` replace the trimming
  and blank checks six places did by hand. Usernames, passwords, and
  invitation codes are not trimmed.
- Reason: the rule sits beside the field, so a route cannot skip it
  (creating a collection did), and the UI can show the error under its
  field.

### Each item type has its own table — 2026-11-30
- Every item type (consoles, games, and next books) is its own table with
  its own `collection_id`. There is no shared base item table and no ORM
  inheritance. Code that spans types (search, delete counts, stats) builds
  a type-neutral shape when it reads, one query per item type, as `GET
  /items` already does.
- Reason: item types share almost nothing beyond `id` and `collection_id`
  (a book has an author and a format; a game has a console and a last
  played date; even `condition` uses video-game terms). Plain models are
  the simplest SQLAlchemy setup, and the pattern is the one consoles and
  games already use (owner).
- Chosen over joined-table inheritance (a join on every item query for
  little shared data) and single-table inheritance (one wide table of
  mostly null columns).

### Categories, collections, and item types — 2026-10-05
- A **collection** is a user-owned container, separate from the category
  taxonomy. Broad categories (Video Games, Books, Shoes, Music) contain item
  types (video games and consoles; CDs and vinyl).
- Each collection has a type. `video_game` is the only supported type, enforced
  by a database check constraint, and UI rendering dispatches on it through
  typed registries so a new type must register its workspace and stats
  renderer (2026-10-08).
- ~~**Open:** database and ORM inheritance strategy and the shared item name.~~
  Settled 2026-11-30: "Each item type has its own table".

### Video-game rules — 2026-10-05
- **Console records** represent physical devices: a console label (for
  example `Xbox 360`), an edition/details value, and a condition. Labels are
  scoped per collection, and several records may share one label.
- **Game records** store one console label (not a device), a `name`, a
  `condition`, an optional `last_played` date, and a `completed` boolean
  defaulting to false. Photos are deferred.
- ~~Console must exist before a game for its label.~~ Superseded 2026-10-16
  (see above). The game dropdown shows each distinct label once.
- Condition is a fixed list: `Loose`, `CIB`, `New`, `Item & Box`.
- Deleting a console edition is allowed while another edition of the same
  label remains; deleting the last edition is blocked while games use the
  label. Game deletion asks for confirmation.
- Duplicate game and console names are allowed within a collection.
- The module is named `video_games` (not `catalog`) to avoid implying a
  shared reference catalog.

## Code and UI conventions

### Generic controls are built generic from the start — 2026-12-04
- A control whose behavior is not tied to one collection type lives in
  `src/components/`, is named for what it does, and takes its
  type-specific text and limits as props. `LastPlayedPicker` became
  `PastDatePicker` and `ConsoleLabelCombobox` became `PickOrAddCombobox`
  when books needed them.
- Reason: about seven collection types are expected, and each needs the
  same few controls. A control first built inside one type's feature
  cannot be imported by another (the lint rule), so it has to be moved
  and renamed later anyway.

### The UI writes the text for API validation errors — 2026-11-15
- A 422's `detail` is parsed into field issues: the field from `loc`, and
  text the UI writes from the error's `type` and `ctx` ("Must be 200
  characters or fewer"). Forms show each under its field with
  react-hook-form's `setError`; the form-level message is a fixed sentence.
  Our own validators' messages (`ValueError` in a Pydantic validator) are
  shown without Pydantic's "Value error, " prefix, so they must be written
  for the user. An error type the UI has no text for gets only the fixed
  sentence.
- Reason: the owner wants no unfriendly messages. The API returns
  machine-readable errors and the UI owns the wording, as zod already does
  for the same limits; react-hook-form documents `setError` for server
  errors. Rewriting messages in a FastAPI exception handler was rejected:
  it would put UI wording in the API.

### Each collection type gets its own package, nested under collections — 2026-11-06
- Backend: `app/collections/video_games/`, and later `app/collections/books/`
  and so on, instead of `video_games_*.py` files beside the shared
  collection code. Nested rather than top-level (`app/video_games/`) because
  a type is a kind of collection, and the path should show it (owner).
- Models stay in `app/models/`, where Alembic and `Base` find every table.
- The UI does the same: a type's API modules and types sit in its feature
  folder, not in the shared `lib/api/` and `types/`.
- Not built yet: plan item 6d.

### Every placeholder is 14px — 2026-11-06
- One `::placeholder { font-size: var(--text-sm); }` rule in the base layer
  of `index.css`, at every width. Typed text keeps the `Input` size (16px on
  phones, so iOS does not zoom; 14px from `md`).
- Reason: "Select or add a console" did not fit the phone drawer at 16px,
  and the owner wanted the full text and one size for every placeholder.
  Chosen over a class on the console combobox alone (sizes would differ)
  and over editing the generated `input.tsx` and `textarea.tsx` (a
  reinstall would undo it).

### shadcn style is `base-vega` — 2026-11-23
- `components.json` sets `"style": "base-vega"`, and every installed
  component was re-added from it with `shadcn add … --overwrite` (not
  `init` or `apply`, which would replace the theme and font). The four
  logged local edits were re-applied (`.github/copilot-instructions.md`).
- Reason: until 2026-11-21 most components were still the old `new-york`
  ones (36px controls, 24px card spacing), because the switch to
  `base-nova` used `--no-reinstall`. Updating them to `base-nova` made the
  whole UI compact (32px, 16px card spacing), which the owner found too
  small. `base-luma` was tried next: its fields have no border and a
  `bg-input/50` fill, and with our darkened `--input` (below, "Muted text
  and input borders darkened to meet contrast") the fill came out grey;
  a borderless field cannot reach the 3:1 edge contrast either way.
  `base-vega` is shadcn's classic look at the old sizes (36px,
  `rounded-md`, bordered fields on a white background, 24px card spacing).
- To check a component against the registry:
  `https://ui.shadcn.com/r/styles/base-vega/<name>.json`.
- **Supersedes** the style choice in "shadcn style is `base-nova`" (below);
  its notes on keeping our theme still apply.

### shadcn style is `base-nova`, with our own theme kept — 2026-11-05
- The project was on `new-york`, which has no Base UI version, so `shadcn add`
  kept delivering Radix components during the move to Base UI. The owner chose
  to fix that now rather than at the end of the migration, and to stay on
  shadcn rather than change component libraries.
- Done with `npx shadcn@latest init --base base --preset nova --force
  --no-reinstall`, which leaves existing components alone.
- That command also replaces the theme tokens and font. Those were restored;
  kept are the style, `@import "shadcn/tailwind.css"` and the `shadcn` package
  (Base components use its variants), and `lib/utils.ts` re-exporting `cn`.
  Re-running `init` or `apply` will replace the theme again.
- New components may look like `base-nova` until their classes are adjusted.

### Search covers your own collections, and share links — 2026-10-31
- Signed in, search always covers every collection the user owns, with no
  option to limit it to the selected collection, and not collections shared
  with them. Each result shows the item, a little information about it, and
  its collection.
- A share link page can search its one collection.
- Not now: shared collections in search, or an "include shared
  collections" checkbox; reconsider with the sharing-with-users screen
  (plan item 10a).
- **Search runs in the browser** for both: the signed-in search loads every
  owned item once from one endpoint, and the link page filters the lists it
  already has. One TypeScript matching function serves both. Chosen over a
  server search (`GET /search?q=`) plus a browser filter on the link page,
  which would have put the matching rule in two languages, and over a
  server search for link pages too, which would have pushed against their
  rate limit. Fits the owner's scale (about 500 items, roughly 100 KB of
  JSON); revisit around 10,000 items.
- **Search takes over the page.** The bar sits above the collection, and
  focusing it slides a results panel over the collection area, with no
  collection shown as selected. Before typing it lists the first 50 items
  alphabetically. A result opens its collection with its editor open.
  Search mode is in the URL (`?q=`), so back and refresh work. Details are
  in plan item 8a.
- **`?item=` opens every edit drawer** (owner, 2026-11-02). Row clicks
  set it too, not only search results, so there is one way an existing
  item's drawer opens: back closes it, refresh keeps it, and the managers
  read one source. Chosen over URL for search and local state for rows,
  which would have kept two paths in sync. The Add drawers stay in local
  state, since a new item has no id to name.
- Reason: the owner's call. Searching across collections finds an item
  without knowing which one holds it; keeping to owned collections keeps
  the first version simple. Everything below the bar is scoped to the
  selected collection, so a search field there would read as "search this
  collection"; taking over the page makes the global scope unmistakable.
  Chosen over a plain results swap, a sidebar field (hidden behind the menu
  on phones), and a Cmd+K dialog (a modal, and a new component).

### One way to write each thing, frontend and backend — 2026-10-31
- **Installed shadcn components only** in new and changed UI code; no raw
  `<button>`, `<input>`, `<label>`, `<select>`, or `<textarea>`. Destructive
  final actions are an outline `Button` with `border-destructive
  text-destructive` (the `destructive` variant is solid red, which is not
  the app's style).
- **One form pattern** for every submitted form, even one field: a zod
  schema in `src/schemas/`, `useForm` with `zodResolver`, and the shadcn
  `Form`/`FormField` components. Chosen over `form.register` on raw inputs
  because it uses the installed components, wires labels, `aria-invalid`, and
  error messages automatically, and keeps validation in one typed place.
- **Backend:** dependencies are `Annotated` aliases; collection access is
  declared in the route signature through the `permissions.py` dependencies
  (`OwnedCollectionDep` added for grants and links); queries use `select()`,
  never `db.query()`; request schemas set `extra="forbid"` so an unknown
  field is a 422, not silently dropped.
- Reason: the owner found new code copying old patterns (raw buttons beside
  `Button` in one file, a `useState` form, `db.query()` in new routes) and
  wants one consistent, current way. Rules are in
  `.github/copilot-instructions.md`. Older code is converted in plan items
  6a (UI) and 6d (backend), not as drive-by edits; new code follows the
  rules even inside an unconverted file.

### Copy buttons confirm briefly — 2026-10-31
- "Copy link" reads "Copied" for 2 seconds, then resets, and a visually
  hidden status message announces "Link copied". If copying fails, the URL
  is shown to copy by hand until the next try.
- Reason: the common pattern (GitHub, IBM Carbon); a button stuck on
  "Copied" stops being true and makes copying again unclear. Screen readers
  do not reliably announce a label change on a focused button, so the
  announcement is a live region.

### List rows open the editor; Delete lives in the drawer — 2026-10-30
- Console and game rows have no buttons. For an owner, the whole row is one
  button (named "Edit <item>" for screen readers, with a chevron and a hover
  tint) that opens the edit drawer. The drawer ends with a red-outlined
  "Delete console" / "Delete game", set apart by a rule, shown only when
  editing an existing item; it still asks the browser to confirm, and a
  successful delete closes the drawer.
- Reason: side-by-side Edit and Delete under every row (tried the same day,
  half width each) doubled each row's height, repeated two large buttons
  down the list, and gave Delete the same weight as Edit. Tapping the row
  is the common list pattern (iOS, Material) and keeps the destructive
  action one deliberate step away.
- `ConsoleList`, `GameList`, and `ListRow` render the rows; the read-only
  link page uses the same lists without `onSelect`.
- **Revised 2026-11-02 (owner): the edit drawer's layout.** The header holds
  drawer controls only (title and Close). Save and Cancel sit in a footer
  pinned to the bottom, full width, Save above Cancel. Delete is a red
  trash-can icon button (named and titled "Delete game" / "Delete
  console") at the top right of the item area, under the header's border:
  item actions live with the item, apart from both the drawer's Close and
  Save, and most visits never delete. It still confirms first. Replaces
  the red-outlined Delete at the end of the drawer, which outweighed Save
  and sat beside it; chosen over a trash icon beside Close (mixes drawer
  and item actions) and one beside Cancel in the footer (an easy mis-tap).
- **Collections use the same drawer** (owner, 2026-11-03). An "Edit"
  button beside Share on the collection heading opens "Edit collection":
  the name field, the trash icon, and the pinned footer, as above. Its
  delete confirms inside the drawer, listing what goes with the
  collection, with a red-outline "Delete collection" (the share-link
  pattern, since a whole collection deserves more than the browser's
  `confirm`). Chosen over a menu on each sidebar row, which needs an
  uninstalled component and is behind the menu button on phones.
- **Opening an item shows it before editing it** (owner, 2026-11-03;
  plan item 8d): rows are now named "View <item>", and Delete is in the
  view only, a red-outline button with the trash icon and text (owner: an
  icon alone looked strange beside the labeled Edit). Most visits are to look, not to change. Edit
  mode is local state, not in the URL: nobody needs a link to an edit
  screen, a refresh loses typed changes anyway, and back closing the
  drawer matches every other drawer. Chosen over `?mode=edit`.
- **An open drawer's state lives inside the drawer** (owner, 2026-11-03).
  The form, mutations, edit mode, and shown item are in a component rendered
  inside `DrawerContent`; a small hook (`useItemDrawer`) says only what is
  open. The state then holds still through the closing animation and resets
  by unmounting. Chosen over a wrapper that kept the last rendered content,
  and over hook state in the always-mounted manager, which needed
  hand-written reset tracking, effects, and guards. No state machine or
  reducer: the URL owns which item is open and the query owns its data, so
  copying them into one would add a second source of truth.

### The UI moves to Base UI by shadcn's migration skill — 2026-11-04
- shadcn's default and recommendation for new work is Base UI, and Vaul, which
  our drawer is built on, says it is unmaintained. Radix is not deprecated and
  shadcn does not require this; it is the owner's choice.
- Done by the documented route, the `migrate-radix-to-base` skill. Chosen over
  hand-editing `components.json` to a `base-*` style, which was tried and
  reverted: the docs say the style "cannot be changed after initialization".
- Whether to switch style at the end is open: the skill leaves it to the
  owner, since `new-york` keeps `shadcn add` on Radix versions. Steps are plan
  item 5a.

### Login branding: backdrop text, two fonts, two brand colors — 2026-10-18
- The login page shows "DON'T LOOK AT MY STUFF" as a faint full-screen
  background. DON'T is turned sideways on the left, at the screen's full height
  (its width capped at a quarter of the screen); LOOK / AT MY / STUFF is
  stacked beside it, each line stretched to the width left over. The whole
  group is centered. On a wide screen the height limit makes the lines narrower
  than the space, so the group is centered rather than stretched. Tried and
  dropped: choosing one, two, or three lines to fit the screen shape, and a
  single block sized to the largest fit; the owner preferred the plain
  centered stack.
- The text is measured in the browser (font-independent) and re-fitted on
  resize and font load. It is decorative and hidden from assistive tech. The
  login card is 80% opaque so the text shows through faintly; computed
  contrast stays about 19:1 for body text, but muted text drops to the AA
  line at lower opacity, so do not go below 80% without checking.
- Fonts: Fira Code is the app font (`--font-sans`); Półtawski Nowy is for the
  logo text only (`--font-logo`). Both come from `@fontsource-variable`
  packages, so they are self-hosted and visitors' browsers make no request to
  a font service.
- Brand colors, taken from the owner's portfolio site palette: `--teal`
  (`#17b890`, the selected-collection accent bar) and `--red` (`#ba3f2c`, a
  dark red from flamingo's hue, 5.25:1 on `#fafafa`; used for DON'T and
  intended for errors). Dark-mode variants and the `aa`/`aaa` variants are not
  defined; `--destructive` has not been repointed.
- The sidebar header shows a `D.L.A.M.S.` wordmark instead of the "D" square
  and "DLAMS" text, in the same two fonts and colors: the logo font, the first
  D and its period in `red`, the rest in the sidebar text color at full
  strength, fitted to the old header height (76px). The periods mark it as an
  acronym of the login text and cost about a quarter of the size. The home
  link's accessible name stays "DLAMS home", and the app name stays plain
  DLAMS everywhere else.
- The favicon is the wordmark's red D alone, as a static
  `dlams-ui/public/favicon.svg` on a transparent background. The letter is the
  bold Półtawski Nowy D converted to a path (a favicon cannot load web fonts),
  made with a throwaway `fonttools` install outside the repo. SVG only; older
  Safari may show no icon until a PNG fallback is added.
- On phones (below `md`) the login page shows the logo above the form instead
  of behind it, at full strength, because a card centered over the logo hides
  most of it. The page is a three-row grid (logo row, card, empty row of equal
  size), so the card is exactly centered and the logo is fitted to the space
  above it. Tried and dropped: splitting the text above and below the card
  (DON'T LOOK on top, AT MY STUFF below, in two lines or four) and a fixed
  288px logo block above the card. From 768px up, the logo stays faint behind
  the card.
- Below `md` the sidebar is replaced by a top bar with a menu button and a
  small wordmark; the button opens the same sidebar contents in a left drawer,
  which closes when the page location changes (picking a collection).
- Considered and dropped: reusing the login backdrop behind the whole app
  (it would need translucent panels so muted text stays above the AA line),
  and a smaller copy of the login logo in the sidebar header. The owner
  chose the wordmark.


### Generated shadcn files may be edited, with the owner's approval — 2026-10-26
- Editing a file the shadcn CLI generated is allowed when the owner approves
  it. Shadcn's docs call it open code ("The top layer of your component code
  is open for modification"). Before, the rule was never to edit them.
- Reason: axe found the combobox's dropdown-arrow button had no accessible
  name. A one-line `aria-label` on the generated `ComboboxTrigger` was simpler
  than copying its markup into our own component, which would have
  duplicated generated code.
- Cost: a reinstall can overwrite an edit. The local edits are listed in
  `.github/copilot-instructions.md` with how each is noticed if lost; check
  `npx shadcn@latest add <component> --diff` before reinstalling.
- **Supersedes** "never edit generated files" (2026-10-14 conventions). The
  rule that the owner, not Claude, runs the CLI is unchanged.

### Muted text and input borders darkened to meet contrast — 2026-10-27
- Two light-theme tokens in `index.css` changed: `--muted-foreground` (L 0.554
  to 0.52) so small muted text, such as the "owner" badge, reaches the 4.5:1 AA
  line (badge 4.35 to 5.02:1), and `--input` (L 0.929 to 0.65) so input borders
  reach the 3:1 that WCAG 1.4.11 asks of form-field boundaries (1.23 to
  3.23:1). Found by axe-style review of the theme and confirmed by Firefox's
  contrast check on the badge. Ratios are calculated from the tokens.
- The sidebar access badge is a black pill with white text, the same for
  `owner` and `view-only` (owner's choice, 2026-10-27): `bg-foreground` with
  `text-background`, 20.17:1. It was tried grey (4.35:1, failing), then
  solid blue and yellow, then those at 50%, and dropped each as too loud or too
  soft. The `blue` and `yellow` theme colors added for those attempts were
  removed. The word on the badge, not its color, says which access it is.
- The selected-collection bar in the sidebar is `red` instead of `teal`
  (owner's choice, 2026-10-27), the same red as the D in the logo. Teal was
  2.42:1 against the sidebar, under the 3:1 WCAG 1.4.11 asks of a graphical
  cue, and the bar is the only visible cue for the selection (the selected and
  unselected text colors are near-identical). Red is 5.23:1. The `teal` theme
  color stays in `index.css` but nothing uses it now.
- Not changed: `--ring`, and the dark theme tokens, which the app never turns
  on.
- **Supersedes** the "default input border is about 1.2:1" finding in the
  plan's accessibility item.

### Combobox popups render inside their drawer through a `container` prop — 2026-10-17
- **Superseded 2026-11-05:** with the drawer on Base UI, picking an option
  no longer closes it (owner-checked on desktop and in the iOS Simulator), so
  the `container` prop and the drawer ref wiring were removed.
- A combobox popup renders in a portal outside the drawer, so a click on an
  option can count as an outside click and close the drawer. `ComboboxContent`
  in the generated `combobox.tsx` accepts a `container` prop for the portal,
  and the console and game drawers pass a ref on their `DrawerContent`
  through `ConsoleLabelCombobox`.
- This is a local edit to a generated shadcn file (see the 2026-10-26 entry
  below for the rule). A reinstall removes it, and `tsc` then fails on the `container` prop, which points at what to
  re-apply.
- Tried and dropped: an `onInteractOutside` handler that matches the popup
  with a selector (fragile), a drawer wrapper component with the same handler,
  and Base UI's `inline` list (always open, so it does not scale to many
  consoles). A combobox popup shell composed in our own file would avoid the
  edit but duplicates the generated popup markup.
- The drawer-dismissal cause was never confirmed in a browser or from the
  library docs.

### Leave the shadcn CLI's `cn` import alone — 2026-10-14
- The shadcn CLI generates `import { cn } from "cn"` and adds the `cn` npm
  package (a drop-in for clsx plus tailwind-merge). Removing the package the
  same day broke the production UI build: the pushed commit dropped the
  package while `drawer.tsx` still imported it, because the fix to
  `drawer.tsx` was not in that commit.
- Decision: keep the `cn` package and do not rewrite generated imports. Older
  components keep using `@/lib/utils`; the two helpers do the same job.
- Reason: the CLI re-adds it on every component install, so fighting it costs
  more than the small duplication.

- Prefer feature/domain-focused files; keep route pages structural.
  Separate API modules by resource.
- Nontrivial component workflows (loading, state, mutations) live in focused
  custom hooks.
- Create/edit forms open in a right-side drawer, one drawer at a time, with
  visibility state local to the feature. Destructive actions stay
  confirmations.
- Use React Hook Form for submitted data-entry forms.
- Server state lives in TanStack Query; destructure the fields a component
  uses and derive views with `select` or a feature hook. Do not mirror query
  data in React state. Zustand only for genuinely shared client state
  (superseded 2026-10-14: Zustand was unused and removed; see the plan's
  open questions for the demo overlay).
- Keep authorization rules in shared helpers (for example
  `canWriteCollection`); the API remains authoritative.
- Avoid `void` on promises unless a lint rule or fire-and-forget boundary
  needs it.
- Ask before changing styling after the owner's styling pass, and before
  installing packages or running the shadcn CLI.
- Backend tests use `unittest`. Add tests only where they protect
  authentication, authorization, or persistent-data boundaries.
- Frontend testing, when added (2026-10-12), stays light: few tests, mostly
  integration, asserting on user-visible behavior rather than implementation
  details. Static checks (TypeScript, ESLint) carry the rest.
- Testing reference point (2026-10-26): Kent C. Dodds, "Write tests. Not too
  many. Mostly integration." (https://kentcdodds.com/blog/write-tests) is the
  guide for when to write a test and which kind: the testing trophy, no
  coverage target, no implementation-detail tests, minimal mocking. The rules
  are in `.github/copilot-instructions.md` ("Testing"). This sharpens the
  entry above; it does not supersede it.
