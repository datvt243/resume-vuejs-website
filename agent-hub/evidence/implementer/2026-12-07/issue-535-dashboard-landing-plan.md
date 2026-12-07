# Implementer — issue-535-dashboard-landing

- Task: #535 "Land on the Dashboard after login instead of Thông tin cơ bản" — https://github.com/datvt243/resume-vuejs-website/issues/535
- Branch: `feature/issue-535-land-on-the` (cut from synced `staging` @ 34abbe4 via `gh issue develop`; not main/staging)
- Node: `issue-535-dashboard-landing` (haven/diagrams/dev-loop.prime-mermaid.md, IN_PROGRESS)
- Status: sealed_pending_verifier

## Hub bytes before: 103142
## Feature doc: doctrine/features/auth-login.md — Behavior #4, #6, #15, Acceptance `(#535 …)` rows, Edge cases; open questions 8 + 9 answered by operator 2026-12-07 (analyst spec: evidence/analyst/2026-12-07/auth-login-dashboard-landing-spec.md)

## Diff
- `src/utilities/index.ts` — `safeRedirect` fallback `'/dashboard/information'` → `'/'`.
- `src/routers/index.ts` — import `safeRedirect`; `GUEST_ONLY` list; `beforeEach` first branch: signed-in + guest-only `to.name` → `next(safeRedirect(to.query.redirect))`, except when that target resolves to the current route (`from.matched.length && router.resolve(target).fullPath === from.fullPath`) → `next(false)` (see Dead ends: vue-router 4.4.0 leaves the URL on the guest hash after a same-page redirect on Back).
- `src/composables/useAuthRedirect.ts` — removed `GUEST_ONLY`, the `router.isReady()` one-shot guest check and the `safeRedirect` import; doc comment now points to the router guard. The forced-logout `watch` is unchanged.
- `src/pages/auth/PageRegister.vue`, `PageForgotPassword.vue`, `PageResetPassword.vue` — removed the own `isAuthenticated → router.push('/dashboard/information')` block and the now-unused `authStore` import. Also removed `useRouter` + `router` from PageForgotPassword, where nothing else used them. Register/Reset still use `router` for their submit handlers.
- `src/utilities/index.spec.ts` — fallback expectation `/dashboard/information` → `/`.
- `src/composables/useAuthRedirect.spec.ts` — the guest-only tests are removed (moved to the router spec), as are the now-unused forgot/reset test routes. The forced-logout, public-route, no-navigate and reload tests are unchanged.
- `src/routers/index.spec.ts` — the `authStore` mock is now mutable (`vi.hoisted`), and the #533 title test signs out before `push('/login')`; `afterEach` restores it. New `describe('router guest-only guard (#535)')`: signed-in on `/login`, `/register`, `/forgot-password`, `/reset-password?token=abc` and `/login?redirect=/register` → `/`; `/login?redirect=/dashboard/preview` → that target; Back from Dashboard pages to `/register` → `/`; URL stays `#/` after Back or a hash edit from `/`; signed out, all 4 stay put (query kept). Lazy page mocks were added for the routes the tests visit.
- `agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` — node row appended.
- PageLogin.vue is unchanged: it keeps its own check for the layout-swap remount (spec decision).

## Command (verbatim from doctrine/MEMORY.md)
`npm run test` · `npm run build` · `npm run lint` · `npm run typecheck` (repo root)

## Output (final run, after the review fixes)
```
      Tests  568 passed (568)          # Test Files 72 passed (72)
✓ built in 3.84s
lint exit 0
typecheck errors: 68                   # baseline 75; grep of the output for routers/index|useAuthRedirect|utilities/index|pages/auth/Page(Register|Forgot|Reset) → no hits
```
Real tests apply (the diff touches files with `.spec.ts`).

## Mutation check
Guard condition replaced with `if (false)` (the file was restored from a scratchpad copy afterwards): 7 of the new router guard tests failed (`Tests 7 failed | 9 passed (16)`). The URL-sync test was written before its fix and failed first: `Expected: "#/" Received: "#/register"`. With the fix: `Tests 18 passed (18)`.

## Greps (acceptance)
- `grep -n "'/dashboard/information'" src/utilities/index.ts` → no output
- `grep -n "dashboard/information\|isAuthenticated" src/pages/auth/PageRegister.vue src/pages/auth/PageForgotPassword.vue src/pages/auth/PageResetPassword.vue` → no output
- `grep -n "isReady\|GUEST_ONLY" src/composables/useAuthRedirect.ts` → no output

## Manual (npm run dev :5173, Claude-started then stopped; debug Chrome :9888 + Playwright; `qa.full@example.com` only, logins only, no data writes)
Final run, after the guard fix (hash | h1):
- `login (no query) -> #/ | h1=Tổng quan`
- `Back 1 -> #/ | h1=Tổng quan` · `Back 2 -> #/ | h1=Tổng quan` (history register → login → /); the register form never showed
- `hash edit #/forgot-password -> #/ | h1=Tổng quan` · `hash edit #/register -> #/ | h1=Tổng quan`
- `fresh load #/register?redirect=/dashboard/preview -> #/dashboard/preview | h1=Xem trước CV`
- `fresh load #/reset-password?token=abc -> #/` · `fresh load #/forgot-password -> #/` · `fresh load #/login -> #/`
- `login ?redirect=https://example.com -> #/ | h1=Tổng quan`, origin `http://localhost:5173`
- `login ?redirect=//example.com -> #/ | h1=Tổng quan`, origin `http://localhost:5173`
- `login ?redirect=/%5Cexample.com` → **not confirmed after the fix**: the backend answered `HTTP 429 POST /auth/login` (rate limit after about 8 logins), so the login never happened. In the first run (guard without the `next(false)` tweak) the result was `#/`. The tweak only touches guest-page navigations whose target is the current route. The login flow pushes from `/login` to `/`, which isn't the current route, so it isn't affected. The safeRedirect unit test covers `/\a.com` → `/`.
- `signed-out #/reset-password?token=abc -> #/reset-password?token=abc | h1=Đặt lại mật khẩu`
- First line of that run (`signed-out #/register -> #/login?redirect=/`) is a script artifact: the browser was still signed in from the previous run, so the guard redirected to `/` before the script cleared storage and reloaded.

## Acceptance (auth-login.md #535 rows)
| Criterion | Evidence |
|---|---|
| Plain login + 3 unsafe redirects land on `#/`, origin kept | Manual: no query, https, `//` ✔; `/%5C` blocked by 429 live, unit-covered |
| `safeRedirect` spec rejected → `/` | utilities/index.spec.ts in 568 pass |
| Guest cases moved to router spec | routers/index.spec.ts 18 pass |
| 3 greps empty | Greps above |
| Signed in, fresh load of register/forgot/reset → `#/`; `register?redirect=/dashboard/preview` → target | Manual |
| Router spec guard cases (signed in → `/`, `?redirect=` honored, `?redirect=/register` → `/`, signed out stays) | routers/index.spec.ts |
| useAuthRedirect spec passes, guest tests moved, forced-logout + public-route tests unchanged | 568 pass; diff removes only guest tests + 2 unused routes |
| Live register → login → Back ×2 never shows the form; hash `#/forgot-password` → `#/` | Manual |
| Signed in, `#/login` → `#/` | Manual |
| Comments per code-comments.md | New comments are WHY-only `//` one-liners, with no issue refs (`(#535)` was removed from the router comment) |

## Supersedes: none
`grep -n "535" haven/diagrams/dev-loop.prime-mermaid.md` showed only this node.

## Review (/code-review medium, background fork; 8 findings)
1. Raw `?redirect=` compared to the normalized `from.fullPath` → **fixed**: `router.resolve(target).fullPath`.
2. A signed-in user loses a reset email link → **by spec**: auth-login.md Edge case "(#535) Signed in, opening a password-reset email link … → `/`; the token is not used", a consequence of operator Q9. It matches the old page-level behavior, which sent the user to Information.
3. `GUEST_ONLY` duplicates the guest list in the `safeRedirect` regex → cleanup, out of scope → Noticed.
4. The Dashboard may briefly render from an empty candidateStore right after login (PageLogin pushes before `candidate/` resolves) → **plausible, not confirmed**. Not measured live because of the 429; recorded under Noticed.
5. PageLogin's comment duplicates the guard → its comment still states the remount case correctly; no change.
6. The #533 test restores auth only at the end of its body → **fixed**: restored in `afterEach`.
7. `await popped` could hang → false positive: vitest's per-test timeout (5s) fails the test with a message.
8. Unused forgot/reset routes in useAuthRedirect.spec → **fixed**: removed.

## Noticed, not done
- `GUEST_ONLY` (router) and the regex in `safeRedirect` list the same 4 guest routes. A `meta.guestOnly` flag would give one source of truth.
- Review finding 4: possible empty-checklist flash on the Dashboard right after login. To check: log in with throttling and look at PageHome's first render.
- Backend rate-limits `POST auth/login` (429 after about 8 logins in a few minutes). Live checks should keep logins few.

## Dead ends
- First guard version `next(safeRedirect(...))` always. Live: after login, Back → `#/login` while h1 stayed `Tổng quan`, and a later hash edit → `#/login?redirect=/`. Cause (node_modules/vue-router/dist/vue-router.mjs `setupListeners`, v4.4.0): a popstate redirect calls `pushWithRedirect(error.to)` without `force`. A target equal to the current route is a NAVIGATION_DUPLICATED failure, and the URL is only restored when `!info.delta`. Fix: `next(false)` for that case; the abort path calls `routerHistory.go(-info.delta)` (or `go(-1)` for delta 0).
- First Back test used `vi.waitFor` straight after `router.back()`. It passed without the fix because jsdom's popstate is async and the hash was still `#/`. Changed to await the `popstate` event first, after which it failed as expected.
- `next(cond ? false : target)` → TS2769 (no overload for `false | string`) and typecheck went 68 → 69 → split into if/else, back to 68.
