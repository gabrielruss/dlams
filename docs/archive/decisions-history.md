# DLAMS decisions history

Entries moved out of [`decisions.md`](../decisions.md) on 2026-12-05 (plan
item 19), word for word: superseded decisions and finished one-off
priorities. History only; the current rule is in `decisions.md`.

## Repository and delivery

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

## Accounts and access

### Superseded: Browser-local demo editing — 2026-10-29
- **Superseded** the same day by "Demo sessions: a temporary sandbox account
  per visitor". Never deployed. It was built twice, first as a list of changes
  laid over the API data and then as a stand-in API over a `localStorage`
  copy, and removed in favor of a real, private copy on the server.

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

## Code and UI conventions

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

## Early conventions (2026-10-14)

An unheaded list at the end of `decisions.md`; the current rules are in
`.github/copilot-instructions.md`.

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
