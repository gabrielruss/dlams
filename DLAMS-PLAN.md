# DLAMS plan

Last updated: 2026-12-05

The current state of the project. For why things are the way they are, see
[`docs/decisions.md`](./docs/decisions.md). Finished work is in
[`docs/archive/plan-history.md`](./docs/archive/plan-history.md); history
to 2026-10-09 is in [`docs/archive/`](./docs/archive/).

## Where we left off (2026-12-05)

Start here in a new session. This block is rewritten at the end of a session,
never appended to. History lives in git and `docs/decisions.md`.

- **Status (2026-12-05).** `main` has everything; nothing is in progress.
  Last merges: #30 (books, item 11), #32 (the old video-game stats code
  removed, and the docs restructured, item 19). Run `git status` and `git
  log` first: the owner commits, pushes, and merges, and a push to `main`
  deploys (docs included). Create a branch from `main` before any change.
  `gh` is installed and logged in; do not watch CI unless asked.
- **Docs layout (new 2026-12-05):** `CLAUDE.md` says which docs to read
  always (this file, the conventions file) and which only when the work
  needs them. Finished work goes to `docs/archive/plan-history.md`, not
  this file; superseded decisions to `docs/archive/decisions-history.md`;
  old ops history to `.private/ops-notes-history.md`.
- **Next step: build the wishlist** (item 20) on the `wishlist` branch.
  Designed with the owner on 2026-12-05 (decision "Wishlist design").
  Not committed. Layer 1 (migration `d3a7f2c8e156` and API) built
  2026-12-05; layer 2 (UI types, `status` sent on every save,
  `itemsWithStatus` in `lib/itemStatus.ts`, share-page counts owned only)
  2026-12-07. Updates must send `status`; creates default to owned
  (owner, 2026-12-07). Checked 2026-12-07: 138 backend tests, Ruff, 110
  UI tests, lint, format check, build. The migration has not been run on
  Postgres yet. Layer 3 (visible UI), step 1 done 2026-12-07: video
  games' "Wanted consoles" and "Wanted games" cards above Consoles and
  Games (`ConsoleManager` and `GameManager` take a `status`; changed from
  one Wishlist card, which was too big, 2026-12-09), owned lists
  filtered, wanted Add drawers (`GameDrawer`, `ConsoleDrawer`
  extracted), wanted view shows only wanted fields; 118 UI tests, lint,
  format check, build. Step 2 done 2026-12-09: video games' "Got it"
  button (in `ItemActions`, wanted items only) opens the form with every
  field, titled "Add game to collection"; saving makes the item owned.
  Every successful save (add, edit, Got it) now closes the drawer before
  the lists refresh (owner, 2026-12-09: handing a Got it item off to the
  owned card's drawer made the screen jump, and edits match it). 121 UI
  tests, lint, format check, build. Step 3 done 2026-12-09: share page
  shows "Wanted consoles"/"Wanted games" (and "Wanted books") cards above
  the owned cards, only when the collection has wanted items
  (`SharedListCard`); book rows skip a missing format (`bookRowDetails`).
  124 UI tests, lint, format check, build. Step 4 done 2026-12-09:
  books get the same "Wanted books" card, Add, and "Got it"
  (`BookManager` takes a `status`; `BookDrawer` extracted); a wanted
  book's Format offers "Any format" (form-only `bookFormOptions` in
  `books/schemas.ts`), which saves no format. 128 UI tests, lint, format
  check, build. Step 5 done 2026-12-09: search results tag wanted items
  with a red "Wishlist" Badge (owner installed `badge`; `ListRow`
  takes an optional `badge`). The sidebar's access pill was removed
  (item 21). 129 UI tests, lint, format check, build. Step 6 done 2026-12-09: the
  delete-collection confirm adds "N wishlist items" (wanted counts of
  every type, summed). 130 UI tests, lint, format check, build. All of
  layer 3 is built; still to do: a browser check, and the migration on
  Postgres.
- **After the wishlist:** tags (item 18).
- **New convention (2026-12-04):** a control whose behavior is not tied to
  one collection type is built generic from the start in `components/`
  (`PastDatePicker`, `PickOrAddCombobox`, `OptionSelect`); see the
  conventions file, Frontend.
- **What is verified.** Run by Claude on 2026-12-04 (the stats removal):
  126 backend tests, Ruff, 109 UI tests, lint, format check, type check
  and build. The owner checked books in a browser on 2026-12-04.
- **Migrations:** the API runs them on start. The owner relies on the
  nightly backup and does not take a manual one before a migration
  (2026-12-04).
- **Later items:** item 15 (phone drawers), item 17 (shadcn `Sidebar`,
  after item 15's iPhone checks), item 12 (images), and the rest of "Next
  up". The lint exception (`collectionTypeDispatchFiles`, now 3 files)
  stays until those files stop importing the types' features.
- **Waiting on the owner:** the hands-on checks (item 6: keyboard, 200%
  zoom, phone menu, VoiceOver; the phone checks in Known issues and item
  16); the `npm audit` items (Known issues); whether
  to add a line saying Claude creates the branch to the conventions file.
- **Local test data:** the local account `delete-me` has two collections,
  one console, and one game added by the Playwright pass. Demo sandboxes
  are capped at 10 locally; reuse one signed-in session when scripting.
  The local stack (Docker) is often off; ask before starting it.
- **The `shadcn` skill** (`dlams-ui/.claude/skills/shadcn`, a link into
  `.agents/skills/`) loads once a session opens a file under `dlams-ui/`,
  not at startup. Its `rules/` files (forms, composition, icons, styling)
  are the guide for using the components.
- **Testing on an iPhone without deploying:** Xcode's Simulator (`open -a
  Simulator`) reaches the Mac's `localhost`. Turn off I/O → Keyboard →
  Connect Hardware Keyboard to get the on-screen keyboard. Mac Safari's
  Develop menu inspects the Simulator's page (console for measurements).
  If a drawer field still zooms the page, hold Option and drag to pinch
  back out.
- **Things to remember about the code.**
  - Tests sit beside the feature they cover. `renderApp(route)` in
    `dlams-ui/src/test/renderApp.tsx` renders the real app; register MSW
    handlers per test with `server.use(...)`; add an axe check with
    `expectNoViolations(container)`. A request with no handler fails with a
    network error and prints `[MSW] Error: intercepted a request without a
    matching request handler`; the test fails only if what it checks
    depends on that request, so read the output for MSW errors. Any test
    that opens an owned collection needs `GET /collections/1/links` (the
    Share button) and `GET /console-labels` handlers. Inside a drawer,
    the tests use `element.focus()` and `user.keyboard(...)` instead of
    clicks (pointer events threw in jsdom under Vaul; not rechecked since
    the move to Base UI). Pages are lazy-loaded, and `test/setup.ts`
    imports each one before the tests; a new page must be added there
    too, or the first test that renders it can time out. While a drawer is open the
    page behind it is hidden from the accessibility tree, so query it with
    `hidden: true`. MemoryRouter cannot test back and forward. MSW mocks
    never return a 422.
  - Backend tests call route functions directly against SQLite, which does
    not enforce foreign keys; delete child rows explicitly (as
    `delete_sandbox_user` and `delete_collection` do) and test that. Routes take
    the collection from a dependency, so tests pass the collection in and
    test access rules on the dependency functions.
  - URL state: `?collection=`, `?q=` (search open, even empty), and
    `?item=<type>-<id>` (an item's drawer); names and the item format are
    in `lib/urlParams.ts`. Picking a sidebar collection drops `q` and
    `item`.
  - Share links are not an access level: `/shared/{token}` looks the token up
    and returns read-only data. `OwnedCollectionDep` guards managing links, not
    reading them.
  - New code follows the conventions file even inside an unconverted file:
    shadcn components, the form pattern, query hooks returning a named
    object, at most two `?` in a ternary chain, `Annotated` aliases,
    `select()`, request schemas extending `RequestSchema`. The 6a grep lists raw
    form elements left in older code.
  - Generated shadcn files need the owner's approval to edit (local edits to
    `drawer.tsx`, `combobox.tsx`, and `calendar.tsx` are listed in
    `.github/copilot-instructions.md`). The owner runs the shadcn CLI. To
    see whether a file is current, compare it with
    `https://ui.shadcn.com/r/styles/base-vega/<name>.json` (read-only);
    the CLI's install-time rewrites (`"use client"`, import paths, icon
    placeholders, `cn-*` marker classes) are not differences.
  - In our own components never use the `cn` helper, do not add code
    comments (but never remove or reword the owner's own comments; some
    are in `searchEntries.ts`), and never use the
    owner's name in tests or fixtures (use `test-user`, `demo-user`).
  - Styling: ask before any styling change; the owner's direct request is the
    go-ahead. Destructive actions are `<Button variant="destructive">`;
    deleting from a drawer starts with the trash-can icon. Notices and
    errors are an `Alert` with `AlertDescription`. `red` is the brand
    color.
  - Formatting: Prettier formats the UI (a hook runs it on each edited
    file); Ruff formats the backend. Run `npm run format:check` and
    `.venv/bin/ruff check .` / `.venv/bin/ruff format --check .` along with
    the tests. macOS `sed` has no `\b`; use exact-match edits for renames.
- **How the owner likes to work:** one decision per message; give a
  recommendation and one question rather than several; the owner often edits
  UI wording directly, so read the current file before changing text and
  keep their wording; they like to see a change before committing to it and
  will revert freely, so keep changes small and easy to undo; build features
  in layers (endpoint, then data layer, then visible UI), one step per
  review; prefer fewer features over messy code, and one consistent pattern
  over several. They want descriptive names that say where a value comes
  from, and simple helpers over already-loaded data rather than clever
  generic code; they review closely and will question loops, vague names,
  and hooks whose names do not match what they return. They apply AHA
  (avoid hasty abstractions): share what is truly the same now, leave the
  rest until a third case (except generic controls, built generic from
  the start; conventions file, 2026-12-04). They like UX ideas weighed honestly and will
  push back with their own. They are newer to Python and SQLAlchemy than to
  JS, so JS comparisons help. For commands on the Pi, give one command per
  code block and wait for the output. Do not offer to commit or push. Docs
  stay trim, facts only.

## How to use this document

Before a substantive change: read this file, the relevant folder README, and
the code. Before finishing: update this file only when one of these changed.

- **Status or next steps:** keep "Current status" and "Next up" true.
  When an item is done, move it to `docs/archive/plan-history.md`; this
  file keeps open work only.
- **A decision was made:** add it to `docs/decisions.md` with the date, the
  reason, and what it supersedes. Mark superseded entries; do not leave them
  presented as current.
- **The structure changed** (a component, endpoint family, data model, auth
  or access rule, deployment flow, or major dependency): update
  `docs/architecture.md`. It describes the present only; put the reason in
  `docs/decisions.md` and link to it.
- **A problem was found or fixed:** update "Known issues" (open items only).
  Say what was actually run and what was not; never claim a test passed
  unless it was run.
- **New user-visible behavior:** tell the owner how to try it manually and
  what result to expect.

Do not log routine refactors; git history covers them. End planning replies
with one concrete next step. At the end of a session, rewrite "Where we left
off".

**This repository is public.** Never put secrets, credentials, hostnames of
real infrastructure, or server layout in tracked files. Operational and
security notes belong in `.private/ops-notes.md`, which is git-ignored and may
be absent on a fresh clone.

## Overview

DLAMS is a private, extensible collection tracker for one owner, with a
shared demo experience. Video games are the first collection type.

One monorepo, three folders:

| Folder | What it is |
| --- | --- |
| `dlams-ui` | React, TypeScript, Vite, Tailwind, shadcn/ui, TanStack Query v5 |
| `dlams-fastapi` | FastAPI, SQLAlchemy 2, Alembic, PostgreSQL |
| `dlams-deployment` | Docker Compose, Nginx |

Startup instructions live in
[`dlams-deployment/README.md`](./dlams-deployment/README.md). Coding
conventions live in
[`.github/copilot-instructions.md`](./.github/copilot-instructions.md).

Pushing to `main` deploys to the production host through one GitHub Actions
workflow on a self-hosted runner (`.github/workflows/deploy.yml`).

## Current status

Everything below is deployed; the last merge is PR #30 (books,
2026-12-04). What shipped when is in
[`docs/archive/plan-history.md`](./docs/archive/plan-history.md).

- **Accounts:** invite-only registration (admin-issued, single-use, 7-day
  invitations, from a sidebar drawer), login and logout with an HTTP-only
  cookie, global roles `user`, `admin`, `template`, and `sandbox`, admin
  user management (`/admin/users`: deactivate, reactivate, make
  template), and a CLI to bootstrap the first admin.
- **Demo:** "Try the demo" copies the template account into a temporary
  sandbox (at most 10; 3 collections and 30 items each; kept 7 days so
  its share links work).
- **Collections and access:** typed collections (`video_game`, `book`),
  renamed and deleted from an Edit drawer; read-only sharing with users
  (API only, no screen) and by link (up to 5 per collection, public page
  at `/s/<token>`). Only the owner writes; admin has no implicit
  collection access.
- **Items:** consoles and games with owner-scoped console labels; books
  with owner-scoped authors. Drawers open read-only first (`?item=`).
- **Search:** across all owned collections (`?q=`), and within a share
  page.
- **UI:** shadcn on Base UI (`base-vega`), the owner's styling pass, and
  an accessibility audit (open checks under item 6).
- **Operations:** CI on every push; the deploy runs after a passing CI on
  `main`; nightly database backup on the Pi.

**Not implemented:** a screen for sharing with a user (10a), deleting a
user (9a), item images (12), moving items between collections (13),
duplicates (14), the wishlist (20), and tags (18).

The latest check results are in "Where we left off".

## Next up

Open items only. Numbers are kept so older notes still match; finished
items are in [`docs/archive/plan-history.md`](./docs/archive/plan-history.md).
The working order is in "Where we left off".

6. **Accessibility: open items.** The audit is done (2026-11-08; full
   findings in the archive). Still for the owner, by hand: the keyboard
   pass, 200% zoom, the phone menu, and VoiceOver (a real phone or the
   Simulator). Deferred or skipped (owner, 2026-11-07): at 200% on a short
   window the calendar opens upward with its top cut off (finding 4); the
   Select's highlighted option is only a faint background (finding 7);
   `--ring` makes a focused field's border lighter than its resting
   border (the focus glow still shows).
9a. **Admins delete users in the UI** (owner, 2026-10-31; replaces the
   2026-10-29 idea of a button that wipes all sandbox accounts). Admin only,
   from "Manage users". Settle first: what deleting does to the user's
   collections, consoles, games, labels, grants, share links, and the
   invitations they issued (the open question under "Open questions");
   whether it covers sandboxes, and whether a bulk delete for them is still
   wanted; and who can be deleted (likely the deactivate rules: never
   yourself or another admin). Constraints: console labels and
   `registration_invitations.created_by_id` are `RESTRICT`, so a plain delete
   of a user with data or issued invitations fails (decision "Admins can
   deactivate a user; delete is deferred"); `delete_sandbox_user` already deletes
   one user's data in a working order and is a starting point. Backups stay
   on the Pi and a hard delete cannot be undone, so the UI confirms first
   with the red-outline destructive button.
10c. **Stats area** (owner, 2026-10-30; later). A dedicated place on the
   page for collection statistics, instead of numbers inside the lists.
   Console game counts were removed from the rows and the API for now. If a
   stat counts across collections, show the cross-collection part only to
   the owner: a share link must not hint at collections that were not
   shared. Design it before building (what to show, where it sits).
10b. **Console color themes** (owner, 2026-10-30; later). Tried and reverted
   the same day: an NES theme (controller light grey `#c5c5c5`, dark grey
   `#3d3d3d`, black `#1a1a1a`, red `#c3232b`, approximations) setting only the
   logo D, button, and text colors, with white backgrounds kept, built as a
   `--nes-*` palette mapped onto the tokens so SNES and other themes can
   follow. Lessons: secondary buttons are white with a border today, so a
   secondary color needs `bg-secondary` on them; a grey sidebar makes its two
   secondary buttons disappear.
10a. **Later sharing ideas** (owner, 2026-10-30): a People section in the
   share drawer (share by username on the existing grants API; built and
   removed 2026-10-30; settle first whether "User not found" should also
   cover deactivated accounts, and add a rate limit), owners inviting people,
   contributor (edit) access for shared users, a "keep this account" resume
   link for sandboxes, and "last opened" on share links.
11. **Further item types.** Books are done (merged 2026-12-04, PR #30;
    what was built is in the archive). A type is its own table, backend
    package (`app/collections/<type>/`), and feature folder, registered in
    `collection_types.py`, `collectionWorkspaceResolver.ts`, and
    `app/sharedCollectionViews.tsx`. Its searchable fields are written
    twice (the type's `items.py` and its `*Searchable` function); keep
    them in step. Later (owner): a series name for books in a set.
12. **Item images** (owner, 2026-10-31; important, lower priority for now).
    Photos on consoles and games; the owner considers the app limited
    without them. Not designed. Questions to settle first:
    - Storage: files on the Pi's disk or in the database, and backups (the
      nightly `pg_dump` covers only the database, and backups are not
      copied off the Pi).
    - Limits: size and count per item, accepted types (no SVG), and
      resizing (likely a new dependency such as Pillow; needs approval).
    - Demo sandboxes are public: whether they can upload at all, and a cap
      if so.
    - Share links: how a link page shows images without exposing other
      files.
    - Security: uploads make the deferred dependency upgrades urgent. The
      2026-10-12 audit judged the Starlette advisories unreachable partly
      because there are no form or file uploads (Known issues); do those
      upgrades before building this.
13. **Move items between collections of the same type** (owner,
    2026-10-31; later). An owner moves a console or game to another of
    their own collections of the same type. Not designed. Notes: the API
    must check that the target collection is owned by the same user and is
    the same type (the conventions forbid trusting a client-supplied
    cross-collection id), and apply the target's sandbox item limit.
    Console labels belong to the owner, so they move with no change. An
    item moved out of a shared collection leaves its share links. Open:
    one item at a time from its edit drawer (a collection picker; needs the
    shadcn `select`) or several at once. Not part of the wishlist (owner,
    2026-12-05): "Got it" keeps an item in its collection.
14. **Duplicate item finder** (owner, 2026-10-31; later). Lists items that
    look like duplicates across the owner's collections, for example the
    same game name and console label. Not designed. Notes: reuse search's
    pieces (the endpoint that lists every owned item, and the
    accent-insensitive normalization), so it can run in the browser. Some
    duplicates are deliberate (two copies in different condition), so it
    only points them out, with links to open, move (item 13), or delete
    each one. Open: what counts as a duplicate per type, and where it
    lives.
15. **Phone-friendly drawers** (owner, 2026-11-05; later). The owner found
    the shadcn and Base UI demo drawers easier to use on a phone than ours.
    shadcn's docs open them from the bottom on phones and from the side on
    larger screens (`swipeDirection={isMobile ? "down" : "right"}`), with an
    optional swipe handle. A styling change; the owner sets the scope.
    Re-evaluate then the side-drawer `100svh` height in `drawer.tsx` (a
    local edit, 2026-11-05, for iOS 26 Safari's toolbar hiding the footer).
16. **Next bug-fix batch** (owner, 2026-11-05). Not investigated yet.
    - **Console combobox `Add "name"`:** sometimes picking the Add row closes
      the list without setting the new console. Intermittent; not yet
      reproduced. Skipped 2026-11-06 (owner): it was seen before the move
      to Base UI and may be gone; reopen if it shows up again. `ConsoleLabelCombobox.tsx` adds the typed name to the item
      list only while it has no exact match.
    - **Last played: no future dates.** API done 2026-11-06:
      `LastPlayedDate` in `video_games_schemas.py` refuses a date after
      today in UTC (the server's zone, never behind a US user's today)
      with a 422, on `GameCreate` and `GameUpdate`; 1 test. Form done the
      same day; replaced the same day in 6a by the shadcn date picker,
      which disables days after today, and a zod rule in
      `schemas/games.ts`.
    - **Console placeholder on phones. Done 2026-11-06, not yet checked on
      a phone:** "Select or add a console" did not fit at 16px. The text is
      kept; every placeholder is now 14px at every width (a `::placeholder`
      rule in `index.css`, `docs/decisions.md`); typed text stays 16px on
      phones. Calculated to fit from about a 360px-wide screen.
    - **Last played shown as `MM-DD-YYYY`. Done 2026-11-06** (owner's
      format, `11-05-2026`). Date helpers are named for their format:
      `isoDateToMonthDayYear` in `dlams-ui/src/lib/dates.ts` (used by
      `GameDetails.tsx`, `GameList.tsx`, and the date picker), and `date_to_month_day_year` in
      `dlams-fastapi/app/dates.py` (the search detail line in
      `video_games_items.py`). Forms and the API still use `YYYY-MM-DD`.
    - Related, already in Known issues: iPhone auto-zoom on the drawer form
      fields.

17. **shadcn `Sidebar`** (owner, 2026-11-21; later). Consider replacing
    `SidebarFrame`, `AppSidebar`'s phone `Drawer`, and the collection list
    with shadcn's `Sidebar` (`npx shadcn@latest add sidebar`; pulls in
    `sheet`, `tooltip`, `skeleton`, `use-mobile`). Held off because its
    strengths (desktop collapsing, ⌘B, icon mode, nested menus) are not
    needed yet; the phone menu would move from the iPhone-checked Base UI
    `Drawer` (with its `100svh` edit) to an untested `Sheet`; tests need a
    `matchMedia` stub; the registry file imports `IconPlaceholder`; and
    closing the phone sheet on navigation is not in the docs. Decide after
    item 15's iPhone checks. If done: `collapsible="offcanvas"` with a
    `SidebarTrigger` at every width, frame first, then the footer links as
    `SidebarMenuButton`, then (owner decides) the collection list.

18. **Tags** (owner, 2026-12-02; after the wishlist, item 20, since
    2026-12-04). Not designed. Tags are labels the owner picks, many per
    item, that the app only searches and filters by ("signed",
    "favorite"). Anything the app must act on is a status instead (see
    item 20). "Games to sell" stays a collection for now: share links are
    per collection, so a buyer can get a link to just that list.

20. **Wishlist** (owner, 2026-12-04; the next feature, before tags).
    Items the owner wants but does not own yet, kept in the collection
    they would join. Designed (owner, 2026-12-04 and 2026-12-05;
    `docs/decisions.md`, "Wishlist is a status, not a tag" and "Wishlist
    design"):
    - A `status` column (`'owned'` or `'wanted'`) on `consoles`, `games`,
      and `books`; check constraints require condition (consoles, games)
      and format (books) when owned.
    - Wanted fields: console: console label, edition (optional). Game:
      name, console label. Book: title, author, edition and format
      (optional).
    - "Got it" makes the item owned in the same collection and asks for
      the missing fields; the item keeps its id.
    - Left out of collection counts; shown on share pages in wanted
      cards above the owned ones; in search with a Wishlist badge.
    - Each item type gets its own wanted card ("Wanted games") above its
      owned card, and the wanted cards come first on phones (changed from
      one Wishlist card, 2026-12-09).
    - Adding a wanted item starts from the Add button in its wanted
      card, which opens the type's existing Add drawer showing only
      the wanted fields.

21. **Sidebar access badges** (owner, 2026-12-09; after a screen for
    sharing a collection with another user). The sidebar showed each
    collection's access ("owner", "view-only") in a pill; it was removed
    on 2026-12-09 because every collection is "owner" until users can
    share with each other from the app (today a grant can only be made
    through the API, and the sidebar already lists collections shared
    with you). Once that screen exists, add the access back as a
    `<Badge>` beside the collection name in `CollectionNavigation.tsx`,
    a different color from search's red "Wishlist" badge.

## Known issues

- On a phone, the admin users table scrolls sideways inside its bordered box,
  and the Make template and Deactivate buttons are in the last column, so an admin
  swipes right to reach them. Checked by reading the code on 2026-10-23, not
  in a browser. Left as is (admin-only, not on the visitor path). The cheap
  fixes are hiding the Created column below `md` or stacking each user as a
  card.
- On a phone, an item drawer could stay at its keyboard-open height after
  the keyboard closed (owner-reported 2026-11-04, under Vaul). With the Base
  UI drawer the keyboard no longer resizes it, so it cannot stay small
  (owner-checked in the iOS Simulator, 2026-11-05). Not yet checked on a
  real phone. While the keyboard is open, the pinned Save / Cancel sit
  behind it.
- On iPhones, tapping a field in the console and game drawer forms zooms
  the page in, and it stays zoomed (seen in the iOS Simulator, 2026-11-05).
  iOS zooms on inputs whose text is under 16px; these are raw inputs with
  `text-sm`. A game's Edit focuses its name field, so it zooms at once.
  shadcn's `Input` uses `text-base md:text-sm`, so converting these forms
  (item 6a) should fix it. Converted 2026-11-06; not yet checked on an
  iPhone or in the Simulator. The Condition select's trigger keeps
  `text-base md:text-sm` for the same reason (vega's trigger is
  `text-sm`; rechecked 2026-11-25, item 6c).
- The deploy runs `git pull origin main`, not the commit CI passed, so two
  pushes close together can deploy the second before its CI finishes.
- Backups stay on the Pi (decided 2026-10-15): a nightly dump runs at 03:15
  and keeps 14 days in `~/dlams-backups` on the host, but there is no
  off-device copy, so losing the Pi's storage loses the backups with the
  database. Accepted for now. The restore test passed on 2026-10-15 (2 users, no
  collections or games) and again on 2026-10-29 with the demo content (3 users,
  3 collections, 6 consoles, 6 games, matching production).
- Dependency audit (2026-10-12): `npm audit` on `dlams-ui` reports 0
  vulnerabilities. `pip-audit` on `dlams-fastapi/requirements.txt` reports 27
  advisories in 10 packages (starlette, cryptography, pyasn1, ecdsa, anyio,
  and others); it gives no severity. Reading the advisories against the code,
  none appear reachable from the network given how the app uses these
  packages (HS256-only JWTs, no form or file uploads, no static-file serving
  from the API). Several have no fixed version (`ecdsa`, `python-jose`).
  Upgrading is deferred (decided 2026-10-12) and is a separate, explicitly
  requested change because FastAPI 0.115.12 requires `starlette<0.47`.
- Frontend test tooling was installed 2026-10-26 and has 29 tests, including `vitest-axe` accessibility checks. `npm audit` reports 4
  vulnerabilities after the install: `vitest`/`@vitest/mocker` and `tinypool`
  (dev-only; the fix is a downgrade to Vitest 2.0.5) and `zod` (runtime; `npm
  audit fix` resolves it). Upgrades are deferred. Backend tests use `unittest`; Ruff and
  pytest are not configured. **2026-11-02:** the Prettier install's audit
  summary showed 16 (13 moderate, 1 high, 2 critical); Prettier has no
  dependencies, so these arrived some other way since 2026-10-26.
  **2026-11-05, read with `npm audit`:** 15 (2 low, 11 moderate, 2
  critical). Critical: `vitest` and `tinypool` (test tooling). Low or
  moderate: `shadcn` and its dependencies `@shadcn/registry`, `deepmerge`,
  `ts-morph`, `@ts-morph/common` (added 2026-11-05; the app imports only
  its CSS), and `typescript-eslint` / `minimatch` (lint tooling). `zod` is
  no longer listed. Do not run `npm audit fix --force`: it proposes
  `vitest@2.0.5` and `shadcn@1.0.0`, both downgrades. The same install warned `EBADENGINE`: the owner's
  Mac runs Node 23, which `eslint-visitor-keys` does not list as supported
  (the Docker build uses Node 20).
- Migration `951a8354c293` uses a PostgreSQL-only `ALTER COLUMN`, so the full
  migration chain cannot be replayed on SQLite.
- Direct cross-origin browser calls to the API fail without CORS. The
  supported development workflows avoid this with a same-origin Vite proxy.

## Open questions

- What should deleting a user do to the collections, consoles, and games
  they own, and to invitations they issued? Decide before building item 9a
  (admins delete users, planned 2026-10-31); backups exist only on the Pi,
  so a hard delete is hard to undo.
- Should collection owners, not only admins, be able to invite someone with a
  grant on their own collection attached?
- What features beyond the first game-list workflow are in scope for the
  private app and for the demo?
