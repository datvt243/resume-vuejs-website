# 2026-12-14 - issue-568-logout-requests
- Worker: implementer · Version: 0.1.0
- Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `issue-568-logout-requests`
- Branch: `fix/issue-568-logout-fires-9` (off `staging` @ 0f868ff, linked via `gh issue develop`)
- Task: #568 [QC][P3] Logout fires 9 data requests that all return 401 (full issue body passed by /todo).
- Status: sealed_pending_verifier

## Hub bytes before: 103599

## Feature doc: doctrine/features/auth-login.md
Behavior #13 (logout: POST auth/logout best-effort, clear user/tokens/candidate store, navigate to `/login`) is unchanged — the fix only removes the stray data requests between clearing state and reaching `/login`. Doc not edited.

## Root cause (differs from the issue's guess)
`useCandidate`/`useVisitStats` only fetch on mount, so emptying the store alone refetches nothing. The refetch comes from `App.vue`: `<component :is="store.isAuthenticated ? LayoutDefault : LayoutAuth"><RouterView/></component>`. `logOut()` → `setTokens()` clears the refresh token → `isAuthenticated` false → layout component changes → the slot (still the `/` route = PageHome) is **remounted** under LayoutAuth before `router.push('/login')` resolves → every `onBeforeMount`/`watch(immediate)` fetch fires with no token. Shown by the spec below: without the fix the page's mount spy is called 2× (`expected "spy" to be called 1 times, but got 2 times`).
Issue's first suggestion (navigate first) does not work as-is: `/login` is guest-only in the router guard, so pushing it while still authenticated bounces back. Fixing at the render point also covers the forced-logout paths (`services/base.ts:152`, `services/axios.ts:80`, `PageConfirmEmailChange.vue:46`) which call `logOut()` the same way.

## Prior fixes
`git log --oneline -n 5 -- src/App.vue src/stores/auth.ts` → 4e72eac, 8e05ac2 (logout sends refresh token, failed refresh → /login), 8320965, 07abe99, a6d7789 (redirect to /login after forced logout). None touch the layout/RouterView render condition. Notes citing `App.vue`: issue-428-430-auth-redirects, issue-408-452-download-overlay-menu, issue-531 — none about logout requests.

## Acceptance criteria (node)
1. Logging out from an auth-only page sends only `POST auth/logout` — no data GETs (issue Expected).
2. After logout the app is on `/login` with the login form shown (auth-login.md Behavior #13).
3. A spec asserts logout makes no data requests / no page remount (issue Suggested fix).
4. `npm run test`, `npm run build`, `npm run lint` green; `npm run typecheck` ≤ baseline 75, none in touched files.
5. Comments per `doctrine/standards/code-comments.md`.

## Diff
| file | why |
|---|---|
| `src/App.vue` | `useRoute()`; `<RouterView v-if="store.isAuthenticated \|\| !route.meta.requiresAuth" />` + one-line why comment. Public routes (`/resume/:slug`, auth pages, 404) have no `requiresAuth` → always render; signed-in → unchanged. |
| `src/App.spec.ts` (new) | mounts real `App.vue` (layouts/spinner/toasts stubbed, `handleBase`/`useAuthRedirect` mocked, axios mocked) with a real memory router: `/` (requiresAuth, page with `onBeforeMount` spy) and `/login`; runs `authStore().logOut({ router })`; asserts axios.post called once (logout), page mount spy still 1, route `/login`, login rendered. |

`route.meta` is the merged meta of all matched records, so `/dashboard/*` children (and their parent `meta: { requiresAuth: true }`) are covered.

## Command
`npm run test` · `npm run build` · `npm run lint` · `npm run typecheck` (repo root, per doctrine/MEMORY.md)

## Output
- `npx vitest run src/App.spec.ts` with fix: `✓ src/App.spec.ts (1 test)` / `Tests  1 passed (1)`
- same, `src/App.vue` stashed (fix removed): `× App logout (#568) > does not remount the auth-only page (and refetch its data) when logging out` / `→ expected "spy" to be called 1 times, but got 2 times` / `Tests  1 failed (1)`
- `npm run test`: ` Test Files  73 passed (73)` / `      Tests  583 passed (583)`
- `npm run build`: `✓ built in 4.42s` (same pre-existing chunk-size warning only)
- `npm run lint`: `> eslint src --ext .js,.ts,.vue`, exit 0
- `npm run typecheck | grep -c "error TS"` → `68`; `| grep -E "App\.(vue|spec)"` → (no output)
- Comment edit after these runs (removed `(#568)` from the HTML comment, text-only) — no re-run needed for a comment change inside `<!-- -->`; build/lint unaffected.

## Live check (running dev server http://localhost:5173, headless Chrome :9888 via Playwright, QA account qa.full@example.com)
Logged in → landed on `#/` (Dashboard), waited for networkidle, then recorded `/api/v1/` responses (non-OPTIONS) while calling `authStore.logOut({ router })` (what Header's menu item calls, `Header.vue:73`):
```
{"logged":".../#/","after":".../#/login","reqs":["200 POST auth/logout"],"loginForm":1}
```
Before the fix the issue recorded the same flow as 1 logout + 9 × 401 GETs. Menu click itself not driven (same `logOut({ router })` call).

## Acceptance
| Criterion | Evidence |
|---|---|
| 1 only auth/logout | Live `reqs: ["200 POST auth/logout"]`; spec `axios.post` ×1 and page mount spy stays 1 |
| 2 lands on /login | Live `after: #/login`, `loginForm: 1`; spec route `/login`, text `login` |
| 3 spec | `src/App.spec.ts` red without fix (2 mounts), green with it |
| 4 checks | Output: 583 passed, built, lint exit 0, typecheck 68 ≤ 75, none in touched files |
| comments per code-comments.md | One HTML comment stating WHY (layout swap remounts the page); no issue ref |

## Review
`/code-review` skill not run; inline pass over the diff + all `logOut` callers (`Header.vue:73`, `PageAccountSettings.vue:127`, `PageConfirmEmailChange.vue:42,46`, `services/base.ts:152`, `services/axios.ts:80`): no correctness findings. Checked: forced logout without router → page blank until `useAuthRedirect` sends to `/login` (instead of a 401 storm); initial load before router ready → `START_LOCATION` meta `{}` → renders as before; login flow → authenticated before push, unchanged.

## Supersedes: none
`grep -n "568" haven/diagrams/dev-loop.prime-mermaid.md` → only this row.

## Noticed, not done
- `candidateStore().clean()` in `logOut` still runs before navigation; harmless now (no mounted consumer refetches), left as is.
