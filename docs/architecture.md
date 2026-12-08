# DLAMS architecture

Last updated: 2026-12-03

How the system is put together right now. For status and next steps see
[`DLAMS-PLAN.md`](../DLAMS-PLAN.md); for why things are this way see
[`decisions.md`](./decisions.md). This file describes the present only. Hosts,
paths, and server specifics belong in the git-ignored `.private/ops-notes.md`.

## Components

```
Browser ──► Nginx ──► ui   (serves the built React app)
               │
               └────► api  (FastAPI) ──► db (PostgreSQL)
```

| Component | Folder | Responsibility |
| --- | --- | --- |
| UI | `dlams-ui` | React 19 and TypeScript SPA built with Vite. Renders collections, forms, and admin screens; holds no authority of its own. |
| API | `dlams-fastapi` | Authentication, authorization, validation, and all persistent data. The only writer to the database. |
| Database | (image) | PostgreSQL. Schema changes only through Alembic migrations. |
| Edge | `dlams-deployment/nginx.conf` | TLS termination and routing to `ui` and `api`. |

The API is the security boundary. The UI hides controls the user cannot use,
but every rule is enforced server-side.

## Stack

Versions are the declared ranges from `dlams-ui/package.json` and
`dlams-fastapi/requirements.txt`; those files are the source of truth.

**Frontend (`dlams-ui`)**

| Concern | Library |
| --- | --- |
| Framework and build | React 19, TypeScript 5.9, Vite 7 |
| Routing | `react-router-dom` 7 |
| Server state | `@tanstack/react-query` 5 |
| Forms and validation | `react-hook-form`, `@hookform/resolvers`, `zod` 4 |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`), `tw-animate-css`, `class-variance-authority`, `cn` |
| Dates | `date-fns` (formatting and comparison, through `lib/dates.ts`), `react-day-picker` (the shadcn `Calendar`) |
| Components | shadcn/ui, style `base-vega`, over Base UI (`@base-ui/react`); `shadcn` supplies `shadcn/tailwind.css`; `cn` merges classes; `lucide-react` (icons) |
| Lint | ESLint 9 with `typescript-eslint`, `react-hooks`, `react-refresh` (its export rule is off under `src/components/ui/`, where the shadcn CLI writes files) |
| Format | Prettier 3, pinned (`.prettierrc`: no semicolons; `src/components/ui/` ignored) |

There is no client-side store library: server state is TanStack Query, and
the selected collection is in the URL.

**Backend (`dlams-fastapi`)**

| Concern | Library |
| --- | --- |
| Web framework and server | FastAPI (on Starlette), Uvicorn |
| Validation and schemas | Pydantic 2 |
| ORM | SQLAlchemy 2 |
| Migrations | Alembic |
| Database driver | `psycopg2-binary` (PostgreSQL) |
| Passwords | `passlib` with `bcrypt` |
| Tokens | `python-jose` (HS256 JWT; pulls in `ecdsa`, `rsa`) |
| Config | `python-dotenv` |
| Tests | standard-library `unittest` |
| Lint and format | Ruff (dev only, `requirements-dev.txt`; config in `pyproject.toml`) |

Runtime images: API on `python:3.13-bookworm`, UI built on `node:20-alpine`
and served by `nginx:alpine`, database `postgres:15` (development uses 14).

## Request flow

- **Same-origin API.** The browser calls `/api/...` on the same host that
  served the UI. Nginx (in production) and the Vite dev proxy (in
  development) strip the `/api` prefix before forwarding to FastAPI, so the
  API never sees `/api`. CORS is not enabled.
- **UI client.** `dlams-ui/src/lib/api/client.ts` wraps `fetch` with
  `credentials: "include"` and throws `ApiError`. A string `detail` is its
  message. A 422 gets a fixed message and `fieldIssues`: each validation
  error's field (from `loc`) with UI-written text built from its `type` and
  `ctx` (`lib/api/fieldIssues.ts`); Pydantic's own `msg` is never shown.
  Forms put those under their fields with `setFieldErrorsFromApi`
  (`lib/formErrors.ts`).
  One module per shared resource in `lib/api/` (auth, items) builds on it;
  each feature keeps its own API modules in its `api/` folder
  (`features/video-games/api/`, `features/collections/api/`).
- **Server state.** All server data goes through TanStack Query v5
  (`lib/queryClient.ts`: 30 s stale time, no retries). Components use
  per-feature hooks (`useCollections`, `useVideoGamesCollection`,
  `useAdminUsers`, ...). After a write, queries are invalidated rather than
  patched by hand.
- **Routing.** React Router in `app/App.tsx`: `/s/:token` (a share link's
  read-only page, `app/pages/SharedCollection.tsx`) is matched first and never
  checks a session. Each page is loaded on demand (`React.lazy` under one
  `Suspense`), so the login and share pages do not download the collection
  workspace. Everything else goes through `SessionRoutes`: `/` (home),
  `/login`, `/register`, `/admin/users`; it first resolves the current user;
  unauthenticated visitors are redirected to `/login`, non-admins away from
  `/admin/users`.
  The selected collection is kept in the URL (`?collection=`), and so is
  search mode (`?q=`, present even when empty) and the item a search result
  opens (`?item=game-12`); the names are in `lib/urlParams.ts`.

## Authentication and sessions

- Login returns an HTTP-only, `SameSite=Lax` cookie `access_token` holding an
  HS256 JWT (`sub` = username, 30 minute expiry). The `Secure` flag is set by
  the `COOKIE_SECURE` environment variable (true in production).
- `get_current_user` (`app/auth/utils.py`) runs on every protected request:
  it decodes the cookie, then loads the user from the database. A missing or
  deactivated user gets 401, so deactivation takes effect on the next request.
  Login for a deactivated account returns 403 after the password check.
- Passwords are hashed with bcrypt (passlib).
- **Registration is invite-only.** An admin creates an invitation; the raw
  token is shown once, only its SHA-256 hash is stored, it expires after seven
  days, and it is consumed in the same transaction that creates the account.
  New accounts are always role `user`. The invite link carries the token in
  the URL fragment (`/register#invite=...`).
- The first admin is created by an operator command run inside the API
  environment (`python -m app.auth.bootstrap_admin`).
- **Demo sessions.** `POST /demo-sessions` (no sign-in) copies the `template`
  template account into a new `sandbox` account and sets its session cookie.
  The visitor's session lasts 30 minutes and nobody can sign back in, but
  the account stays for 7 days so its share links keep working; the next
  demo request after that deletes it. At most 10 exist: when a new demo
  needs a slot, the oldest sandbox past its session is deleted, one without
  share links first; if every sandbox is mid-session, the demo is busy
  (`app/auth/sandbox.py`). Signing out does not delete a sandbox.

## Authorization model

Two independent layers:

1. **Global role** on the user: `user`, `admin`, `template`, or `sandbox`. `admin` can
   issue invitations, activate or deactivate users, and switch an account
   between `user` and `template` (`require_admin`). Admin confers **no** access
   to other users' collections. A `template` account is an ordinary account
   that demo sessions copy; only its owner signs into it. A test fails if a
   write route does not depend on `get_current_user` (only `/register`,
   `/login`, `/logout`, and `/demo-sessions` are exempt). `sandbox` accounts
   write normally to what they
   own, within 3 collections and 30 items (wanted items included), and are refused on
   every sharing route.
2. **Per-collection access**, resolved in `app/collections/permissions.py`:

   | Access | How it arises | Reads | Persistent writes |
   | --- | --- | --- | --- |
   | `owner` | `collections.owner_id` is the user | yes | yes |
   | `view-only` | a row in `collection_grants` for the user | yes | no (403) |

   All sharing is read-only: only the owner ever writes.

   FastAPI dependencies in `permissions.py` implement this, and routes
   declare them in their signature through `Annotated` aliases.
   `get_collection_with_access` (`CollectionWithAccessDep`) loads the
   collection and the user's access; `get_readable_collection`
   (`ReadableCollectionDep`) and `get_writable_collection`
   (`WritableCollectionDep`, owner only; a grant reader gets 403) build on it.
   `get_owned_collection` (`OwnedCollectionDep`) is owner only and answers
   everyone else with 404; the grant and link routes use it. A user with no
   access gets 404, not 403, so collection ids are not discoverable.
   `DbSessionDep` and `CurrentUserDep` are the aliases for the database session and
   the signed-in user. The UI mirrors write access through
   `lib/permissions.ts` (`canWriteCollection`, `isAdmin`); admin checks go
   through `isAdmin` in the UI and `require_admin` in the API, never a raw
   role string.

## Data model

```
users ─┬─< collections ─┬─< collection_grants >── users
       │                ├─< collection_links
       │                ├─< games ──────┐
       │                └─< consoles ───┤
       ├─< console_labels >─────────────┘
       └─< registration_invitations
```

| Table | Notes |
| --- | --- |
| `users` | `username` (unique), bcrypt `hashed_password`, optional unique `email`, `role` (`user`/`admin`/`template`/`sandbox`, check constraint), `is_active`, `created_at`. |
| `registration_invitations` | `token_hash` (unique), `created_by_id` (RESTRICT), `expires_at`, `redeemed_at`. |
| `collections` | `owner_id` (CASCADE), `name`, `type` (check constraint; `video_game` or `book`). |
| `collection_grants` | One row per (collection, user), unique: that user can read the collection. Cascades from both collection and user. |
| `collection_links` | Read-only share links: `collection_id` (cascades), optional `name` (50), unique random `token` (128 bits), `created_at`. At most 5 per collection, enforced by the API. |
| `console_labels` | Platform names owned by a user (`user_id`, CASCADE), reused across that user's collections; unique per user ignoring case. Created from the console or game form; deleted when no console and no game uses them. |
| `consoles` | One physical console: `collection_id` (CASCADE), `status`, required `console_label_id`, `edition`, `condition` (required when owned, empty when wanted). |
| `games` | One game: `collection_id` (CASCADE), `status`, required `console_label_id`, `name`, `condition` (required when owned), `last_played`, `completed` (the last three empty or false when wanted). |
| `authors` | Author names owned by a user (`user_id`, CASCADE), reused across that user's collections; unique per user ignoring case. |
| `books` | One book: `collection_id` (CASCADE), `status`, required `author_id` (RESTRICT), `title`, `edition`, `format` (`Hardcover` or `Paperback`; required when owned, optional when wanted), `finished_reading` (empty when wanted). |

- `condition` is one of `Loose`, `CIB`, `New`, `Item & Box`.
- `status` is `owned` or `wanted` (a wishlist item; decision "Wishlist
  design"). Check constraints tie the owned-only fields to it, and request
  schemas check the same rules (`app/collections/item_status.py`) so a
  bad request is a 422 under its field. A create without `status` is
  owned; an update must send it. "Got it" is an update that sets
  `owned`; the item keeps its id.
- Consoles and games reference a label with `RESTRICT`, which is why deleting
  a user with data is not yet supported (see decisions).
- Models are in `dlams-fastapi/app/models/`, one module per domain
  (`user.py`, `collection.py`, `video_games.py`), re-exported from
  `models/__init__.py`.

## API surface

All routes are served at the API root (the `/api` prefix is added only by
the edge).

| Area | Routes | Access |
| --- | --- | --- |
| Auth | `POST /register`, `POST /login`, `POST /logout`, `POST /demo-sessions`, `GET /verify` | public / signed-in |
| Invitations | `POST /invitations` | admin |
| Admin users | `GET /admin/users`, `POST /admin/users/{id}/deactivate`, `POST /admin/users/{id}/activate`, `PUT /admin/users/{id}/role` (`user` or `template`), `PUT /admin/users/{id}/password` | admin; role and deactivate never on yourself or another admin; password on yourself but never another admin; never a sandbox |
| Collections | `POST /collections`, `GET /collections`, `GET /collections/{id}` | signed-in; list includes owned and granted |
| Edit and delete collections | `PUT /collections/{id}` (rename; body `name` only), `DELETE /collections/{id}` (also deletes its consoles, games, grants, and share links, then any of the owner's console labels nothing else uses) | collection owner, sandboxes included; a grant reader gets 403 |
| Sharing | `GET`, `POST` (by username), `DELETE` under `/collections/{id}/grants` | collection owner; never a sandbox (no UI yet) |
| Share links | `GET`, `POST` (optional `name`), `DELETE /{link_id}` under `/collections/{id}/links` | collection owner, sandboxes included |
| Shared collection | `GET /shared/{token}`: the collection's name, type, consoles, games, and books; nothing about the owner. 404 "This link is no longer active." | public (no sign-in) |
| Video games | `/collections/{id}/consoles` and `/games` (list, create, update, delete; bodies and responses carry `status`) | read: owner or shared; write: owner |
| Console labels | `GET /console-labels` (the signed-in user's labels) | signed-in |
| Books | `GET`, `POST /collections/{id}/books`; `PUT`, `DELETE /collections/{id}/books/{book_id}` (bodies and responses carry `status`) | read: collection access; write: owner |
| Authors | `GET /authors` (the signed-in user's authors) | signed-in |
| Item counts | `GET /collections/item-counts`: each collection's owned `count` and `wanted_count` per item type, zeros included; one query per item type | signed-in; owned and granted collections |
| Items | `GET /items`: every console, game, and book in the user's own collections, one type-neutral shape (`type`, `id`, `collection_id`, `collection_name`, `status`, `title`, searched `keywords`, shown-only `details`), sorted by title; one query per item type | signed-in; owned collections only |

Handlers are grouped by module: `app/auth/` (`routes.py`, `admin_routes.py`,
`utils.py`, `bootstrap_admin.py`) and `app/collections/` (`routes.py`,
`item_routes.py`, `shared_routes.py`, `permissions.py`, `schemas.py`, and
one package per collection type: `video_games/` with `console_routes.py`,
`game_routes.py`, `label_routes.py` (console labels, used by both), `schemas.py`, and
`items.py`, the type's part of `GET /items`; `books/` with
`book_routes.py`, `author_routes.py`, `schemas.py`, and `items.py`; each
has a `collection_data.py`, below). `item_count_routes.py` is shared. Lists load each row's label in the same query. Routers are registered
in `app/main.py`.

## Collection types

A collection has a `type`, and everything type-specific hangs off it.

- **Backend:** a type's routes, schemas, and search items live in its own
  package under `app/collections/` (`video_games/`, `books/`); its models stay in
  `app/models/`, where Alembic finds every table. The type is constrained in
  the database. `collection_types.py` maps each type to its copy, delete,
  and count functions (in the type's `collection_data.py`), and a test fails
  if a type is missing.
- **Frontend:** `collectionWorkspaceResolver.ts` maps a collection type to its
  workspace component through a typed registry, and
  `app/sharedCollectionViews.tsx` maps it to its share-page counts and
  read-only items (`VideoGameSharedItems`, `BookSharedItems`). Adding a
  type means adding an entry to each; the compiler flags a missing one.
- `video_game` is complete; `book` has its whole API, and its UI can create
  a collection, add, view, edit, and delete books in a drawer, open them
  from search, and show them on the share page (plan item 11). Each item
  type is its own table with no shared base table (`docs/decisions.md`,
  "Each item type has its own table").

## Frontend layout

```
dlams-ui/src/
  main.tsx                   providers
  app/                       composes features; the only place that may
                             import them all
    App.tsx                  routing
    AppSidebar.tsx           collections, invite drawer, admin link, logout
    PageShell.tsx            page layout: sidebar beside the content column
    SidebarFrame.tsx         desktop aside and phone header, with the logo
    sharedCollectionViews.tsx  each type's counts and items on the share page
    pages/                   Home, Login, Register, AdminUsers,
                             SharedCollection (the /s/:token link page)
  hooks/                     shared hooks: useFitOnResize, useAuthQueries
                             (current user, login, logout, register, demo
                             session), useSearchMode, useItemDrawer and
                             useOpenItem (which item's drawer is open),
                             useListSearch (filters a list in place)
  features/                  one folder per feature: components at its root,
                             hooks/ and api/ folders, types.ts, schemas.ts
                             (only the parts it needs)
    admin/                   user management table, hook, API, types
    books/                   book manager, drawer content, form, details,
                             list, workspace, hooks; api/ has books and
                             authors; types.ts and schemas.ts
    auth/                    invite drawer, invitation hook, login and
                             register schemas
    collections/             navigation, workspace dispatch, stats, the Create,
                             Share, and Edit collection drawers, hooks; api/
                             has collections, links, and shared collections
    search/                  search bar, results panel, hooks
    video-games/             console and game managers, drawer content,
                             forms, details, workspace, hooks; api/ has the
                             consoles, games, and console label modules;
                             types.ts and schemas.ts
  components/                shared components only
    ListRow.tsx              the item row every type and search use;
                             ItemActions.tsx and ItemDetailRows.tsx beside it
    CollectionNotices.tsx    demo and read-only notices, for every type
    PastDatePicker.tsx       form controls every type can use;
                             PickOrAddCombobox.tsx and OptionSelect.tsx
                             beside it
    DrawerTitleBar.tsx       drawer title and Close; DrawerBody.tsx and
                             DrawerFooterBar.tsx beside it; PageHeading.tsx
    ui/                      shadcn/ui primitives, base-vega style (alert,
                             button, calendar, card, drawer, field, ...)
  lib/api/                   fetch client, auth, items, and item counts (shared
                             resources)
  lib/                       queryClient, permissions, dates, routes (app
                             paths), urlParams, searchEntries (the search
                             matcher), utils
  types/                     shared TypeScript types (user, auth,
                             collections, items)
  test/                      test setup, MSW server, renderApp, axe helper
```

Each feature keeps its hooks in a `hooks/` folder inside it. Tests
(`*.test.tsx`) sit beside the code they cover. Imports go one way: shared
code never imports `features/` or `app/`, and a feature never imports
`app/` or another feature. ESLint's `no-restricted-imports` enforces it
(`dlams-ui/eslint.config.js`). The one exception is the `collections/`
files that pick each collection type's pieces, which import
`video-games/` and `books/`.

Forms open in right-side drawers. Every drawer has the same layout: a
header with the title and Close only; item actions (Delete, with its trash icon)
at the top right of the item area; Save and Cancel in a footer pinned to the
bottom. An existing item's drawer opens read-only, with its details, Edit,
and Delete, and Edit switches it to the form; Add drawers open straight into
the form. It opens through `?item=` (a row click or a search result), read by
`useItemDrawer`. Each item type's drawer content component and hook
(`GameDrawerContent`, `useGameDrawerContent`, and the console pair) own the
form, mutations, edit mode, and the shown item. They render inside
`DrawerContent`, so that state lasts exactly as long as the drawer, closing
animation included. A collection's Edit and
Share drawers sit beside its heading. The sidebar lists collections with counts
and marks the selected one with a red bar. Its header is a fitted
`D.L.A.M.S.` wordmark linking home (`components/HomeLink.tsx`, around
`components/Wordmark.tsx`, built on `components/FitText.tsx`). Below the `md` breakpoint the sidebar becomes a top
bar with a menu button that opens the same contents in a left drawer
(`app/AppSidebar.tsx`). The login page draws a decorative "DON'T LOOK
AT MY STUFF" logo (`components/BrandLogo.tsx`): behind the card on wide screens
and above it on phones. Both fitted components share the
`hooks/useFitOnResize.ts` hook; the
app font is Fira Code and the brand color `red` is a theme token in
`index.css` (it marks the selected collection and the logo D). The access badge on each sidebar row is a black pill with white text.
Styling is Tailwind with shadcn/ui; the owner's styling pass is complete, so
styling changes need approval (see the conventions file for the rule).

## Environments and deployment

| Mode | Where it runs | Notes |
| --- | --- | --- |
| Production | Docker Compose on one host: `db`, `api`, `ui`, `nginx` | `dlams-deployment/docker-compose.yml`. `SECRET_KEY` is required from an untracked `.env`. |
| Development stack | `dlams-deployment/docker-compose.dev.yml` | Own project name and database volume, separate from production. `make dev` / `make watch` from the repo root. |
| Hybrid | API in Docker, UI on the host | `npm run dev:hybrid`. |
| Host-only | UI and API on the host | See the deployment README. |

- **Migrations run on API start.** The API image's command is
  `alembic upgrade head && uvicorn app.main:app`. Deploying a new migration
  therefore changes the production schema on the next API start.
- **Where production runs.** A single Raspberry Pi, with every service in
  Docker Compose. There is no staging environment. A nightly database backup runs
  on the host (see the deployment README).
- **Deploy.** A GitHub Actions runner is installed on the Pi itself
  (self-hosted, so the Pi polls GitHub for jobs and nothing connects in to
  it). `.github/workflows/deploy.yml` runs when the CI workflow finishes
  (`workflow_run`), only for a successful CI run of a push to `main` in
  this repository. On that runner it does `git pull` in the checkout,
  `docker compose up -d --build api ui nginx`, recreates the `nginx`
  container (it mounts `nginx.conf` as a single file, which a reload would
  not re-read after `git pull`), and lists containers. The `db` service is
  not rebuilt. Images are built on the Pi, so builds are slow.
- **Nginx** routes `/` to the `ui` container and `/api/` to the `api`
  container (prefix stripped). Share links: `/api/shared/` (and `/shared/` on
  the API host) are rate-limited to 30 requests a minute per address (burst
  10, then 429); those routes and the `/s/` pages send
  `X-Robots-Tag: noindex` and `Referrer-Policy: no-referrer`. Responses over
  1 KB of HTML, JSON, JS, CSS, and SVG are gzip-compressed.

## Configuration

| Variable | Used by | Purpose |
| --- | --- | --- |
| `SECRET_KEY` | API | JWT signing; the API refuses to start without it. |
| `DATABASE_URL` | API, Alembic | PostgreSQL connection string. |
| `COOKIE_SECURE` | API | `true` in production so the cookie is `Secure`. |
| `POSTGRES_*` | Compose `db` | Database credentials for the production stack. |
| `VITE_API_URL` | UI build | API base path (the same-origin `/api` proxy). |
| `API_PROXY_TARGET` | Vite dev server | Where the dev proxy forwards `/api`. |

## Testing

- **API:** `unittest` under `dlams-fastapi/tests/`, covering auth,
  invitations, deactivation, collection permissions and types, editing and
  deleting collections, share links, the owned-items list, and video-game
  routes. Run with `make test` (needs a local `dlams-fastapi/.venv`).
- **UI:** Vitest with jsdom, React Testing Library, `user-event`, and MSW
  (`npm test`). The config is the `test` block in `vite.config.ts`; shared
  setup is in `dlams-ui/src/test/` (`setup.ts`, `server.ts`, `renderApp.tsx`).
  Tests render the real app and fake only the network. `npm run lint`,
  `npm run build` (which type-checks), and `npm run format:check` (Prettier)
  are the other checks. Playwright
  end-to-end checks are planned. See the reference in the conventions file
  ("Testing").

## Where to look first

| To change... | Start in |
| --- | --- |
| Who can do what to a collection | `app/collections/permissions.py` |
| A video-game endpoint | `app/collections/video_games/` (`console_routes.py`, `game_routes.py`) |
| The schema | `app/models/` plus a new file in `alembic/versions/` |
| A server-data hook | `dlams-ui/src/features/<feature>/hooks/use*.ts`, and the feature's `api/` (or `lib/api/` if shared) |
| What a collection type renders | `features/collections/collectionWorkspaceResolver.ts` |
| Search | `dlams-ui/src/features/search/`, `app/collections/item_routes.py` and `video_games/items.py` |
| How an item's drawer opens and closes | `hooks/useItemDrawer.ts`, `useOpenItem.ts`, `lib/urlParams.ts`; what it shows: `features/video-games/*DrawerContent*` |
| Dev or deploy wiring | `dlams-deployment/`, root `Makefile`, `.github/workflows/deploy.yml` |
