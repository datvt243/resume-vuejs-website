# Analyst spec — #535 land on the Dashboard after login

## Task (verbatim)
#535 "Land on the Dashboard after login instead of Thông tin cơ bản" — From the UX audit (2026-11-26), verified live. Current: after login, `safeRedirect` (`src/utilities/index.ts`) defaults to `/dashboard/information`, so users never see the Dashboard overview and its completion checklist unless they click it. Fix: default to `/` and update the `safeRedirect` spec. Do this after the Dashboard general-info fix (#525 — already SEALED 2026-11-28), so the checklist is correct when users land there. Acceptance: a plain login with no `?redirect=` lands on the Dashboard.

## Doc path
`agent-hub/doctrine/features/auth-login.md` (existing doc, updated: Issues, Behavior #4/#6/#15, Acceptance, Edge cases, Open question 8, Changelog) + `INDEX.md` row (#535 added). New parts marked `(#535 — draft)`; doc-level verified status untouched (only the SEAL verifies a feat spec).

## Sources read
- `agent-hub/doctrine/domains/PROJECT.md` (Invariants), `agent-hub/doctrine/MEMORY.md` (test commands), `agent-hub/doctrine/features/INDEX.md`, `auth-login.md`, `home-overview.md`
- `src/utilities/index.ts`, `src/utilities/index.spec.ts`, `src/services/auth.ts`, `src/composables/useAuthRedirect.ts`, `src/composables/useAuthRedirect.spec.ts`, `src/pages/auth/Page{Login,Register,ForgotPassword,ResetPassword}.vue`, `src/routers/index.ts`

## Code map
- `src/utilities/index.ts:158-165` — `safeRedirect`; fallback `'/dashboard/information'` on line 165 → `/`. Update the JSDoc if it names the fallback (it doesn't today).
- `src/utilities/index.spec.ts:161-171` — `safeRedirect` spec; the fallback `it.each` title + `toBe('/dashboard/information')` → `/`.
- `src/services/auth.ts:22-63` — `handleLogin` reads `safeRedirect(...)` before login (l.26) and pushes it (l.63). No change needed.
- `src/pages/auth/PageLogin.vue:26-30` — signed-in on mount → `safeRedirect`. No change needed.
- `src/composables/useAuthRedirect.ts:13-17, 31-33` — Q9: remove `GUEST_ONLY`, the `isReady` block, the `safeRedirect` import and the doc-comment paragraph about guest-only pages; keep the `watch` (l.24-29).
- `src/composables/useAuthRedirect.spec.ts:101-134` — guest-only tests (the fallback is asserted at l.106, l.122, l.132). Q9: move them to the router spec with `/` as the fallback (l.114, the explicit-redirect case, stays as written); keep the forced-logout, public-route and reload tests.
- `src/routers/index.ts:161-174` — `beforeEach`: add the guest-only branch (signed in + `to.name` in the guest list → `next(safeRedirect(to.query.redirect))`).
- `src/routers/index.spec.ts` (83 lines, imports the real router) — add the guest-guard tests.
- `src/pages/auth/PageRegister.vue:19-22`, `PageForgotPassword.vue:18-21`, `PageResetPassword.vue:21-23` — own hardcoded push to `/dashboard/information` for signed-in users. Operator answer (Q8): delete the `if (…isAuthenticated) router.push('/dashboard/information')` block and the then-unused `authStore` import. In-app navigation gap → Q9.
- `src/App.vue:28` — single `useAuthRedirect()` call (guest check runs once).
- `src/routers/index.ts:13` — `/` is `PageHome.vue` (Dashboard overview, `requiresAuth`).

## Questions + answers
1. (Open question 8 in the doc) Register / forgot / reset pages push signed-in users to a hardcoded `/dashboard/information` while `useAuthRedirect` pushes them to `safeRedirect()`. After #535 the two disagree (race). → **Operator 2026-12-07:** "Drop own push". Remove the hardcoded redirect from the three pages and let `useAuthRedirect` handle it (default `/`). Applied to Behavior #6 and to the acceptance criteria.
2. (Open question 9, raised by pass 0 re-run) `useAuthRedirect`'s guest-only check runs once, on first load (`useAuthRedirect.ts:31-33`, `App.vue:28`). The router `beforeEach` (`src/routers/index.ts`) only handles `requiresAuth`. After the drop, a signed-in user who reaches these pages by in-app navigation stays on the form: browser Back from Dashboard through `/login` to `/register`, or editing the hash. Today they are redirected. Accept, or add a guest-only check to the router guard? → **Operator 2026-12-07:** "Router guest guard". Analyst decisions taken from the code:
   - The guard covers `/login` too (the same four names as `GUEST_ONLY`).
   - `useAuthRedirect`'s `isReady` one-shot check is removed. Vue Router's `beforeEach` runs on the first navigation, and the existing `requiresAuth` branch already calls `authStore()` on a reload of `/`, so Pinia is ready by then even though `main` calls `app.use(router)` before `app.use(pinia)`.
   - `PageLogin.vue:26-30` keeps its own check: after a successful login, `setTokens` swaps the layout and remounts `PageLogin` while the route is still `/login`. That is not a navigation, so the guard doesn't run.

## Isolation proof
Spawned as a blank-context analyst subagent with only the issue text, the branch name and the existing doc path. No implementer reasoning or diff seen; branch was clean at 34abbe4. Everything above comes from files read in this spawn.
