# 2026-12-28 - issue-581-logout-public-page
- Worker: implementer · Version 0.1.0 · Node: `issue-581-logout-public-page` (haven/diagrams/dev-loop.prime-mermaid.md, row added IN_PROGRESS)
- Task: #581 [QC][P2] Logout on a public page re-runs it (owner visit counted on `/resume/:slug`, used token resent on `PageConfirmEmailChange`). Fix: don't remount public routes on auth change.
- Status: sealed_pending_verifier

## Branch
`fix/issue-581-logout-public-page` (off `staging` @ 665f3d5, linked via `gh issue develop`)

## Hub bytes before
103551

## Feature doc
`doctrine/features/auth-login.md` — Behavior #13 (log out → clear state, navigate to `/login`), #6 (login lands on the safe target directly), #10 (`/resume/:slug` is open).

## Root cause
`src/App.vue` picked the layout with `store.isAuthenticated ? LayoutDefault : LayoutAuth`. `authStore.logOut` clears the user/tokens and THEN pushes `/login`, so the layout component swaps while the old route is still current → Vue remounts the slot (`RouterView`) → the public page's `onMounted`/immediate `watch` load runs again signed out. The #568 fix (`v-if` on RouterView) hides only `requiresAuth` routes, so public pages kept remounting. Proven by the spec below failing on the old `App.vue` (load called 2 times).

## Prior fixes
- `git log --oneline -5 -- src/App.vue` → 595a806 (#568: `RouterView v-if` for auth-only routes — kept, still needed: on logout the auth-only page is hidden until `/login` loads), 4e72eac, 8320965.
- #568's spec (`src/App.spec.ts` "App logout (#568)") still passes unchanged.

## Acceptance criteria (node)
1. Logging out (`logOut({ router })`) on a public page does not run its load again; it ends on `/login` in `LayoutAuth`.
2. A forced logout (`logOut()` without router, e.g. `services/base.ts` token error) on a public page keeps the page mounted (no reload); the layout updates on the next navigation.
3. #568 behavior kept: auth-only page not remounted/refetched on logout.
4. Login still lands on the target (auth-login Behavior #6): `PageLogin` specs green.
5. `npm run test`, `npm run lint`, `npm run build` green; `npm run typecheck` ≤ baseline 75, none in touched files.

## Diff
| File | Why |
|---|---|
| `src/App.vue` | `signedInLayout` ref, set from `store.isAuthenticated` on every `route.fullPath` change (pre-flush watcher → layout + page swap in the same render); `<component :is>` uses it. RouterView `v-if` unchanged; its comment reworded (the swap no longer happens before `/login` loads). |
| `src/pages/auth/PageLogin.vue` | comment only — it said login "remounts this page" via the layout swap, no longer true (login stays in `LayoutAuth` until `handleLogin` pushes the target, `services/auth.ts:63`). |
| `src/App.spec.ts` | new `describe` "App logout on a public page (#581)": 2 tests (AC 1, 2) |

## Command
`npm run test` · `npm run lint` · `npm run typecheck` · `npm run build` (doctrine/MEMORY.md, repo root)

## Output
Old `App.vue` stashed, new spec run:
```
   × App logout on a public page (#581) > does not re-run the page load before going to /login 7ms
     → expected "spy" to be called 1 times, but got 2 times
   × App logout on a public page (#581) > keeps the page mounted on a forced logout, swapping the layout on the next navigation 3ms
     → expected "spy" to be called 1 times, but got 2 times
      Tests  2 failed | 1 passed (3)
```
With the fix, `npx vitest run src/App.spec.ts --reporter=verbose`:
```
 ✓ src/App.spec.ts > App logout (#568) > does not remount the auth-only page (and refetch its data) when logging out
 ✓ src/App.spec.ts > App logout on a public page (#581) > does not re-run the page load before going to /login
 ✓ src/App.spec.ts > App logout on a public page (#581) > keeps the page mounted on a forced logout, swapping the layout on the next navigation
      Tests  3 passed (3)
```
`npx vitest run src/App.spec.ts src/pages/auth` → `PageConfirmEmailChange.spec.ts (5 tests)`, `PageRegister.spec.ts (1 test)`, `PageLogin.spec.ts (4 tests)` all ✓, `Tests  13 passed (13)`.
Full gate:
```
 Test Files  76 passed (76)
      Tests  623 passed (623)
✓ built in 4.20s
lint exit 0
```
Typecheck: `npm run typecheck 2>&1 | grep -c "error TS"` → `67` (baseline 75); `grep -E "App\.vue|PageLogin|App\.spec"` → no lines.

## Acceptance
| # | Criterion | Evidence |
|---|---|---|
| 1 | Router logout on public page: no reload, ends on `/login` in LayoutAuth | test "does not re-run the page load…" ✓: `load` 1 call, path `/login`, `LayoutAuth` found, text `login`; ✗ on old code (2 calls) |
| 2 | Forced logout keeps page; layout swaps on next navigation | test "keeps the page mounted on a forced logout…" ✓: `load` 1 call, text `resume`, after `push('/login')` `LayoutAuth` found; ✗ on old code |
| 3 | #568 kept | "App logout (#568)" ✓ |
| 4 | Login lands on target | `PageLogin.spec.ts (4 tests)` ✓; `handleLogin` pushes `target` itself (`services/auth.ts:63`), independent of the remount |
| 5 | Gate | ## Output: 623 passed, lint exit 0, build ✓, typecheck 67 ≤ 75, none in touched files |
| — | Comments per code-comments.md | `App.vue` new `//` line says why the layout waits for navigation (remount re-runs a public page's load), no `(#N)`; RouterView template comment and PageLogin comment reworded to stay true. Spec test names carry `(#581)` like the existing `(#568)` name, not comments. |

## Review
Inline review (touched files + callers of `logOut`: Header.vue:77, PageAccountSettings.vue:128, PageConfirmEmailChange.vue:42/46, services/base.ts:161, services/axios.ts:80; and `useAuthRedirect`, router `beforeEach`):
- Login: tokens flip `isAuthenticated` true while on `/login` → layout no longer swaps there (PageLogin not remounted); `handleLogin` pushes the target → layout swaps with the navigation. Same landing as Behavior #6. No finding.
- Forced logout on an auth-only route: RouterView hidden (v-if), `useAuthRedirect` pushes `/login` → layout swaps. No finding.
- Forced logout on a public page: page stays in `LayoutDefault` chrome (signed-out Header branch) until the next navigation; sidebar links are `requiresAuth` → guard sends to `/login`. Accepted trade-off (the issue's goal is no remount); listed below.
- `PageConfirmEmailChange` signed in: `logOut({ router })` → page not remounted, so no second `confirm-email-change` call; then `/login`.
- Query-only route changes (Skills tab) re-run the watcher with an unchanged value → no swap. No finding.
- Brief: during the login candidate load the Header (inside LayoutAuth) shows the signed-in menu, previously LayoutDefault chrome. Cosmetic, no finding.

## Supersedes: none
`grep "581" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Noticed, not done
- `doctrine/features/auth-login.md` Behavior #6 last sentence + PageLogin note say the login layout swap remounts `PageLogin`; after this diff it doesn't (outcome — landing on the target — unchanged). Doc wording is now stale; not edited (no operator answer asked, behavior not contradicted).
- After a forced logout on a public page, `LayoutDefault` chrome stays until the next navigation.
- No live `npm run dev` check: the bug is a remount count, shown by the spec; route still loads in jsdom mount.
