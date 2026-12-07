# Sign in, register, sign out, route guard

- Status: verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/auth-login-spec.md`
- Source: backfill from code
- Last verified: 34abbe4
- Issues: #422, #424, #425, #426, #427, #428, #459, #528, #529, #535
- Anchors: `src/pages/auth/PageLogin.vue`, `src/pages/auth/PageRegister.vue`, `src/services/auth.ts`, `src/stores/auth.ts`, `src/services/axios.ts`, `src/routers/index.ts`, `src/composables/useAuthRedirect.ts`, `src/pages/_layouts/Header.vue`

## Goal
A candidate creates an account, signs in to edit their CV, and signs out.
Every dashboard page is reachable only while signed in.

## Behavior
1. Signed-out header shows the "Resume API" logo (links to `/login`), "Login" and "Register" links (the current one highlighted), and the dark/light toggle.
2. `/login` shows a form: Email (required, valid email), Password (required), and a "Forgot password" link to `/forgot-password`. There is no "Remember me" checkbox. Below the fields a short note (vi + en, via i18n) says the session is kept only in this tab: closing it or opening a new tab requires signing in again.
3. Pressing Enter in the email or password field submits, same as clicking the button; the button is never disabled for invalid input (an invalid submit shows the errors and focuses the first bad field, see `form-submit.md`). On submit, a spinner shows; the app sends `POST api/v1/auth/login` with the email and password both trimmed.
4. On success: a green toast with the API's message; the access token is kept in memory only, the refresh token in `sessionStorage` (`refreshToken`, this tab only), the user object in `localStorage` (`user`); the app then loads `GET api/v1/candidate/<email>` into the candidate store and navigates to the `redirect` query value of `/login` when it is a safe internal path (see #15), else to `/` (the Dashboard overview, see `home-overview.md`). *(#535 — draft: was `/dashboard/information`.)*
5. On failure: tokens are cleared and a red toast shows the API's own reason (`error.message`, else `message` when `success === false`), else the generic "login failed" text.
6. Opening `/login` or `/register` while signed in redirects to the safe `redirect` query target (see #15), else `/` *(#535 — draft: was `/dashboard/information`)*. This check also runs when login itself flips the session on (the layout swap remounts `PageLogin`), so login lands on the target directly, with no stop at Information.
   *(#535 — draft, open questions 8–9)* The guest-only pages are `/login`, `/register`, `/forgot-password` and `/reset-password`. The router `beforeEach` guard redirects a signed-in user on **every** navigation to one of them, including the first load, browser Back/Forward and a hand-edited `#/...` hash. The target is `safeRedirect(to.query.redirect)`, so `/` unless a safe `redirect` is given. Because `safeRedirect` refuses guest-only targets, the guard cannot loop. The register, forgot-password and reset-password pages no longer redirect on their own. `useAuthRedirect` drops its one-shot guest-only check (the guard covers it) and keeps only the "auth lost on a protected route → `/login`" watch. `PageLogin` keeps its own setup check, because the login layout swap remounts it without a navigation, so the guard does not run then.
7. `/register` shows Email (required, valid), Password (required, at least 12 characters with a lowercase letter, an uppercase letter, a digit and a special character), Confirm password (must match). No name fields — names are set later on the Information page.
8. On register submit the submit button shows its submitting state until the request settles; the app sends `POST api/v1/auth/register` with `email` trimmed and `password`, `repassword` untrimmed. Success: green toast with the API message, then navigate to `/login`. Failure: red toast with the API's own reason (same extraction as login, #5), else the generic "something went wrong" text.
9. "Signed in" means: a cached user with an email AND a refresh token in this tab. A cached user without a refresh token (e.g. a new tab) counts as signed out.
10. Route guard: every route with `meta.requiresAuth` (`/` and all `/dashboard/*`) sends a signed-out user to `/login?redirect=<the requested path, incl. its query>` (e.g. `/login?redirect=/dashboard/preview`). `/login`, `/register`, `/forgot-password`, `/reset-password`, `/resume/:slug` and the 404 route are open.
11. After a page reload only the refresh token survives; the first API request first calls `POST api/v1/auth/refresh` once. Any 401 whose error code is missing or one of `NO_TOKEN`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, `TOKEN_REVOKED` triggers one refresh and one retry; concurrent requests share a single refresh call. If the refresh fails, the user is signed out and sent to `/login` right away.
12. Signed-in header shows a user menu labelled with the candidate's first + last name, else the email, else "Account" (HTML-escaped). The menu has "View API" (opens `<API>api/me/<email>` in a new tab) and "Log out".
13. Log out: calls `POST api/v1/auth/logout` with the access token and body `{ refreshToken }` so the API can revoke both (best effort — local state is cleared even if it fails), removes `user` from `localStorage`, clears tokens and the candidate store, and navigates to `/login`.
14. `/login` shows a "No account? Register" link to `/register`; `/register` shows an "Already have an account? Log in" link to `/login` (vi + en, via i18n).
15. A `redirect` value is safe only when it is a string that starts with exactly one `/` (not `//`, not `/\`) — i.e. a path inside this app. Anything else (missing, empty, `https://evil.com`, `//evil.com`, `/\evil.com`, `javascript:...`, an array from a repeated `?redirect=`) is ignored and login goes to `/` *(#535 — draft: was `/dashboard/information`)*.
16. (#529) When a login attempt fails (any failure that reaches #5: wrong credentials, rate limit, API unreachable, or the candidate load right after a successful login), the form also shows the same reason as the toast in an inline message with `role="alert"`, in `text-danger`, between the fields and the submit button. It stays until the next attempt actually sends a request (a submit that passes field validation); typing, an invalid submit or a language switch do not clear it. The toast still shows as before. No new i18n key: the text is the API's message, else `error.loginFailed`.

## Acceptance criteria
- `npx vitest run src/stores/auth.spec.ts` passes (store: tokens, `isAuthenticated`, logOut).
- `npx vitest run src/services/auth.spec.ts` passes (login/register handlers).
- `npx vitest run src/services/axios.spec.ts` passes (refresh-once, retry, sign-out on refresh failure).
- Signed out, opening `#/dashboard/skills` lands on `#/login?redirect=/dashboard/skills`.
- Signed out, opening `#/dashboard/preview` then logging in with a QA account lands on `#/dashboard/preview` (not Information).
- (#535) Logging in with a QA account from `#/login` (no query), `#/login?redirect=https://example.com`, `#/login?redirect=//example.com` and `#/login?redirect=/%5Cexample.com` each lands on `#/` (the Dashboard overview with its completion checklist), not `#/dashboard/information`; the browser never leaves the app origin.
- A unit test covers the safe-path check (accepts `/dashboard/preview`, `/dashboard/preview?x=1`; rejects `undefined`, `''`, `https://a.com`, `//a.com`, `/\a.com`, `javascript:alert(1)`, an array) and passes under `npm run test`.
- (#535) `npx vitest run src/utilities/index.spec.ts`: every rejected target in the `safeRedirect` spec (`undefined`, `''`, `https://a.com`, `//a.com`, `/\a.com`, `javascript:alert(1)`, an array, `/login`, `/login?redirect=/x`, `/register`, `/reset-password?token=abc`) returns `/`; accepted paths (incl. `/`) are returned unchanged.
- (#535) The signed-in guest-page cases that used to be in `useAuthRedirect.spec.ts` (`/login`, `/login?redirect=/login`, `/forgot-password`, `/reset-password`, `/reset-password?token=abc` → `/`; `/login?redirect=/dashboard/information?tab=1` → that target) now live in `src/routers/index.spec.ts` (see the Q9 criteria below).
- (#535) `grep -n "'/dashboard/information'" src/utilities/index.ts` returns nothing.
- (#535, Q8) `grep -n "dashboard/information\|isAuthenticated" src/pages/auth/PageRegister.vue src/pages/auth/PageForgotPassword.vue src/pages/auth/PageResetPassword.vue` returns nothing (own redirect removed; `authStore` import removed if now unused, `npm run lint` passes).
- (#535, Q8) Signed in, loading `#/register`, `#/forgot-password` or `#/reset-password?token=abc` (fresh tab load / reload) lands on `#/`; `#/register?redirect=/dashboard/preview` lands on `#/dashboard/preview`.
- (#535, Q9) `npx vitest run src/routers/index.spec.ts` covers the guest guard on the real router. Signed in (`localStorage.user` with an email + `sessionStorage.refreshToken`): `router.push` to `/login`, `/register`, `/forgot-password`, `/reset-password?token=abc` each ends on `/`; `/login?redirect=/dashboard/preview` ends on `/dashboard/preview`; `/login?redirect=/register` ends on `/`. Signed out, each of those four stays where it was pushed (`/reset-password?token=abc` keeps its query).
- (#535, Q9) `grep -n "isReady\|GUEST_ONLY" src/composables/useAuthRedirect.ts` returns nothing; `npx vitest run src/composables/useAuthRedirect.spec.ts` passes with its guest-only redirect tests moved to the router spec, and its forced-logout and public-route tests unchanged.
- (#535, Q9) Live, QA account, signed out on `#/register`: register, then log in → `#/`. Press browser Back twice: each step lands back on `#/`; the register form never shows. Typing `#/forgot-password` into the address bar while signed in → `#/`.
- (#535) Signed in, opening `#/login` lands on `#/`.
- Register with password `short` shows the min-length error and sends no request.
- Opening `#/login`: no checkbox in the form; the tab-only note is visible; the link to `#/register` navigates there. Opening `#/register`: the link to `#/login` navigates there. Switching to EN changes both texts.
- `grep -rn rememberMe src` returns nothing.
- `npm run build` and `npm run lint` pass.
- (#529) `npx vitest run src/services/auth.spec.ts` covers: a failed `handleLogin` hands the page the same message it toasts (API reason, else `t('error.loginFailed')`); a successful one hands none.
- (#529) A `PageLogin` spec (mount, `handleLogin` mocked to fail with `{ error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect' } }`): after submit, `[role="alert"]` text is `Email or password is incorrect` and it sits before `[data-submit]` in the DOM; a second submit clears it while its request is pending; with no failure there is no `[role="alert"]`.
- (#529) Live on `#/login` with a QA account and a wrong password: the red toast shows and, after it disappears (>4s), the inline message under the password field still reads the API's reason.
- After login, `sessionStorage.refreshToken` is set and `localStorage` holds no token.

## Edge cases
- Wrong password → red toast with the API's reason, plus the same reason inline (#16); tokens cleared; stays on `/login`.
- Language switched after a failure → the inline message stays in the language it arrived in (it is the API's text); the next attempt replaces it.
- Two failures in a row with the same message → the alert is cleared at the second request and set again, so screen readers announce it again.
- API unreachable → rejected body is `{ error: { code: 'NETWORK_ERROR', message: <network text> } }`; login shows that message.
- Private mode with blocked `sessionStorage` → the session lasts until reload.
- Refresh token rejected → signed out, `/login`.
- `redirect` points to an unknown internal path (e.g. `/nope`) → login navigates there and the 404 page shows (internal, harmless).
- `redirect=/login` or another guest-only page (`/register`, `/forgot-password`, `/reset-password`) → not a valid target, login goes to `/` *(#535 — draft: was `/dashboard/information`)*.
- (#535) `redirect=/` and no `redirect` now both land on `/` — same page, no difference for the user.
- (#535) Signed in, opening a password-reset email link (`#/reset-password?token=...`) in the same tab → `/`; the token is not used. To use it, sign out first (same as before #535, which went to Information).
- (#535) Signed out, navigating to any guest-only page → no redirect from the guard.
- (#535) Login success while on `/login`: no navigation happens at the flip, so the guard does not run. `handleLogin`'s push and `PageLogin`'s setup check carry the user to the target, as before.
- Signed out on the bare site URL (`/`, Home) → `/login?redirect=/`; login returns to Home (operator 2026-11-22).
- Wrong password with a `redirect` → stays on `/login?redirect=...`, so the next successful attempt still returns to the target.
- A 401 with a non-token code (e.g. `INVALID_CREDENTIALS`) → no refresh, error passed on.

## Out of scope
- Carrying the target through a forced sign-out (refresh failure / `useAuthRedirect` watch) or through the `/register` → `/login` trip: only the route guard adds `redirect` (#428 as written).
- Password reset (see `auth-password-reset.md`).
- Inline error on register / forgot / reset password pages (#529 is login only).
- Marking the email/password fields invalid (`border-danger`, `setFieldError`) on a failed login — the reason is not tied to one field.
- Changing email/password or deleting the account (see `account-settings.md`).
- Cookie-based auth — deliberately not used (the API is a different site; third-party cookies are blocked).

## Open questions
1. "Remember me" is shown but its value is never used — the session is always tab-scoped. Intended placeholder, or should it change token storage? → **Answer (operator 2026-11-07):** Change: remove the checkbox, show an info note that the session is tab-only — #424
2. Register (and forgot/reset) toast on failure reads only `err.message`; the newer API envelope puts the reason in `error.message`, so the toast may be empty. Login already handles both. Should register use the same logic? → **Answer (operator 2026-11-07):** Bug — #422
3. Register sends the email untrimmed while login trims it. Intended? → **Answer (operator 2026-11-07):** Bug: trim — #425
4. When the silent refresh fails, `logOut()` is called without a router, so local state is cleared but the page does not move to `/login` until the next navigation. Intended? → **Answer (operator 2026-11-07):** Bug: navigate right away — #426
5. Login has no link to Register (only the header has one). Intended? → **Answer (operator 2026-11-07):** Change: add links both ways login ↔ register — #424
6. "View API" picks a localhost base only when `window.location.host === 'localhost'`; a dev server on a port (`localhost:5173`) never matches. Intended? → **Answer (operator 2026-11-07):** Bug — #427
7. Successful login always goes to `/dashboard/information`, not to the page the user first tried to open. Intended? → **Answer (operator 2026-11-07):** Change: return to the originally requested page (internal paths only) — #428
8. (#535) Signed-in visits to `/register`, `/forgot-password` and `/reset-password` are also redirected by each page's own setup code, hardcoded to `/dashboard/information` (`PageRegister.vue:19-22`, `PageForgotPassword.vue:18-21`, `PageResetPassword.vue:21-23`), while `useAuthRedirect` sends the same visit to `safeRedirect(...)`. Once the default becomes `/`, the two pushes disagree and the landing page depends on which runs last. Should these three pages also land on `/` (Dashboard) — e.g. by changing their target to `/` or dropping their own push and leaving it to `useAuthRedirect` — or stay on `/dashboard/information`? → **Answer (operator 2026-12-07):** Drop own push — remove the hardcoded `/dashboard/information` redirect from the three pages and let `useAuthRedirect` send signed-in visits to `safeRedirect(...)` (default `/`).
9. (#535, follows from 8) `useAuthRedirect` checks guest-only pages only once, on the first load (`router.isReady().then(...)` in `src/composables/useAuthRedirect.ts:31-33`, called once from `src/App.vue:28`), and the route guard (`src/routers/index.ts` `beforeEach`) only protects `requiresAuth` routes. With the pages' own push gone, a signed-in user who reaches `/register`, `/forgot-password` or `/reset-password` by in-app navigation stays on that form. Two examples: browser Back after register → login → Dashboard (history `/register` → `/login` → `/`), and editing the `#/...` hash in the address bar. Today they are sent to `/dashboard/information`. Accept this (dashboard links never point at these pages while signed in), or also redirect on in-app navigation, e.g. a guest-only check in the router `beforeEach` (also removes the need for `useAuthRedirect`'s one-shot check)? → **Answer (operator 2026-12-07):** Router guest guard — add a guest-only check to the router `beforeEach` that sends signed-in users to `safeRedirect(...)` on every navigation. The analyst decided the details from the code: the guard covers `/login` too, `useAuthRedirect`'s one-shot check is removed (`beforeEach` also runs on the first navigation), and `PageLogin`'s own check stays (the layout-swap remount is not a navigation).

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-11-06 | Backfilled from code | /spec-backfill | - |
| 2026-11-07 | Operator confirmed Behavior + answered all open questions; Status → verified | analyst backfill re-check, see `evidence/analyst/2026-11-07/auth-login-spec.md` | - |
| 2026-11-15 | Behavior #8: register shows submitting state, trims email, error toast uses login's extraction | #420 #422 #425 (operator answers to open questions 2-3) | `issue-420-auth-form-fixes` |
| 2026-11-15 | Behavior #11: failed refresh navigates to `/login`; #13: logout body sends `refreshToken` | #426 (operator answer to open question 4), #459 | `issue-459-logout-refresh-token` |
| 2026-11-22 | Behavior #2: "Remember me" removed, tab-only session note added; #14: login/register cross links | #424 (operator answers to open questions 1 and 5) | - |
| 2026-11-22 | Behavior #4, #10, #15: guard passes `?redirect=`, login returns to a safe internal target | #428 (operator answer to open question 7) | - |
| 2026-11-22 | Behavior #6: a signed-in user on `/login` follows a safe `?redirect=` (was always Information); removed from Out of scope. A bare `/` visit returns to Home after login (`redirect=/`) | #428, operator (implementer pass, review finding: Information flashed before the target) | `issue-428-430-auth-redirects` |
| 2026-12-06 | Behavior #3: Enter submits login; button stays enabled, invalid submit focuses first error (shared VeeForm behavior, `form-submit.md`) | #528 | - |
| 2026-12-06 | Behavior #16: failed login reason also shown inline (`role="alert"`) above the submit button until the next attempt | #529 | - |
| 2026-12-07 | Behavior #4, #6, #15: default post-login target `/dashboard/information` → `/` (Dashboard overview) — draft; open question 8 on register/forgot/reset pages | #535 (UX audit 2026-11-26), after #525 sealed | - |
| 2026-12-07 | Open question 8 answered (drop own push on register/forgot/reset); Behavior #6 extended; open question 9 (in-app navigation gap) raised | operator answer, #535 | - |
| 2026-12-07 | Open question 9 answered: router `beforeEach` guest guard for all four guest-only pages; `useAuthRedirect` one-shot check removed; `PageLogin` own check kept. Behavior #6, AC, edge cases updated | operator answer, #535 | - |
