# issue-533-page-title-focus — implementer plan/evidence

- Node: `issue-533-page-title-focus` (haven/diagrams/dev-loop.prime-mermaid.md, IN_PROGRESS)
- Issue: #533 https://github.com/datvt243/resume-vuejs-website/issues/533 (feat, label enhancement)
- Branch: `feature/issue-533-set-a-document` (off `staging` @ ea464d3, linked via `gh issue develop`)
- Status: sealed_pending_verifier

## Hub bytes before: 103176
## Feature doc: doctrine/features/page-title-focus.md (draft, both open questions answered by operator 2026-12-06)
Node acceptance = the doc's `## Acceptance criteria` 1-6 (pointer, copied below in `## Acceptance`).

## Diff
- `src/routers/index.ts` — `meta.title` i18n key on 25 routes (6 top-level page routes, 18 dashboard children, 404 → `notFound.title`; keys = the same key each page's h1 uses, per the analyst Code map). New exported `setPageTitle(page?)` → `t('common.pageTitle', { page })` or bare `Resume`. `router.afterEach`: skip on failure or same-path (query-only) change; set title from `to.meta.title`; on non-first navigation `nextTick` → focus `document.querySelector('h1')`. `watch(i18n.global.locale)` re-sets the title in place when the current route has a key (public CV has none → its page-set title survives a language switch).
- `src/i18n/index.ts` — `common.pageTitle: '{page} · Resume'` in vi + en.
- `src/components/global/Heading.vue` — level-1 h1 gets `tabindex: -1` (script-focusable, not in Tab order).
- `src/pages/home/PageHome.vue` — sr-only h1 gets `tabindex="-1"`.
- `src/pages/public/PagePublicResume.vue` — `setPageTitle()` at load start (`Resume`), `setPageTitle('<first> <last>')` on success, only if `route.params.slug` is still the fetched identifier (review finding 1).
- `index.html` — static `<title>Resume API</title>` → `<title>Resume</title>` (Behavior 3a).
- `src/routers/index.spec.ts` (new) — 5 tests: first-load title + no focus move; dashboard + auth titles in vi then en without navigation; h1 focus after path change, unchanged focus after query-only `router.replace`; 404 title, `/dashboard` parent → `Resume`, page-set title survives a language switch; every route except `/dashboard` and `/resume/:slug` has a title key present in vi and en.

## Command
`npm run test` · `npm run lint` · `npm run build` · `npm run typecheck` (doctrine/MEMORY.md, repo root)

## Output (final run)
- `npm run test`: ` Test Files  72 passed (72)` / `      Tests  559 passed (559)`
- `npm run lint`: exit 0 (`LINT=0`), no errors printed
- `npm run build`: `✓ built in 4.72s`
- `npm run typecheck`: `68` lines matching `error TS` (baseline 75); `grep -E "routers|i18n|Heading|PageHome|PagePublicResume"` on the error lines → no output (none in changed files)

## Manual (npm run dev :5173, Claude-started then stopped; Playwright; `qa.full@example.com` only, no data writes)
- Logged in, clicked all 18 `#/dashboard/*` sidebar links (JS click on the `<a>`, collapsed groups aren't visible): every title distinct and = h1 text + ` · Resume`, `document.activeElement` = `H1:<same text>` each time, e.g. `#/dashboard/visits | Lượt truy cập hồ sơ · Resume | H1:Lượt truy cập hồ sơ` … `#/dashboard/account-settings | Cài đặt tài khoản · Resume | H1:Cài đặt tài khoản`.
- Language switch (`setUiLang('en')` via the app's own i18n module — the header has no VI|EN button on this build, the switch lives in Account settings): `Account settings · Resume` (h1 `Account settings`), back to vi `Cài đặt tài khoản · Resume`, no navigation.
- Skills tab click → URL `#/dashboard/skills?tab=personal`, title `Kỹ năng · Resume`, activeElement `BUTTON:Kỹ năng cá nhân` (focus not moved).
- After a click navigation to award: h1 `:focus-visible` = `false`, outlineStyle `none` (no ring after mouse nav, Behavior 7).
- Reload `#/dashboard/award`: title `Giải thưởng · Resume`, activeElement `BODY` (Behavior 5a).
- `#/nope`: title `Không tìm thấy trang · Resume`, activeElement `BODY`.
- `#/resume/qa.full@example.com`: while `aria-busy` skeleton → `Resume`; loaded → `Nguyễn Văn Full · Resume`, activeElement `BODY`, `h2.cv-name` = `Nguyễn Văn Full`. Unknown slug `no-such-slug-zz9` → `Resume`, `BODY`.
- Signed out, open `#/dashboard/award` → `#/login?redirect=/dashboard/award`, title `Đăng nhập · Resume`; log in → `#/dashboard/award`, `Giải thưởng · Resume`, activeElement `H1:Giải thưởng` (layout switch edge case).
- Not checked: mobile drawer (<1024px) edge case; real screen-reader announcement.

## Acceptance
| # | Criterion | Evidence |
|---|---|---|
| 1 | spec asserts dashboard + auth title in vi, then en without navigation | `index.spec.ts` test 2 (education, login); test run 559 passed |
| 2 | h1 is activeElement after path nav; unchanged after query-only replace | `index.spec.ts` test 3 |
| 3 | build + lint exit 0; typecheck ≤ 75, none in changed files | Output section: built, LINT=0, 68, grep empty |
| 4 | 18 sidebar links: distinct title = h1 + ` · Resume`, activeElement H1; VI→EN in place | Manual bullets 1-2 |
| 5 | public CV loading/loaded/unknown titles, focus BODY; 404 title; reload keeps BODY | Manual bullets 5-7 |
| 6 | new i18n keys in vi + en | `common.pageTitle` added to both; spec test 5 checks all 25 route keys with `te(k,'vi')`/`te(k,'en')` |
| - | comments per code-comments.md | 4 one-line why-comments (router afterEach/watch/first-load, Heading tabindex, PagePublicResume stale-fetch guard), no what-comments |

## Supersedes: none
(`grep "#533" haven/diagrams/dev-loop.prime-mermaid.md` → only this node.)

## Review
`/code-review medium` on the working-tree diff, 8 findings:
1. Late public-CV fetch overwrites another page's title → **fixed** (slug guard in PagePublicResume), re-ran test/lint.
2. No focus target on 404 / public CV → false positive: operator-answered Q1, spec Behavior 3/6 say focus is not moved there.
3. `querySelector('h1')` takes the first h1 in the document → kept: every routed page has exactly one h1 (grep `<h1`/`:level="1"`: PageHome + Heading level 1 only; no layout/header h1). Noted below.
4. `focus()` may scroll the h1 under the sticky header when the previous page was scrolled → scroll behavior is out of scope per spec; noted below.
5. Keyboard nav shows the browser default focus ring on the h1 → intended (visible focus for keyboard users, DESIGN.md forbids removing outlines); mouse nav shows none (Manual).
6. Literal `Resume` in `setPageTitle` → brand name, the spec's fixed fallback (Behavior 3/3a), same as `index.html`; not translated UI text.
7. `toBe(25)` magic count → **fixed**: test now asserts the untitled routes are exactly `/dashboard` + `/resume/:slug`, so a new untitled route fails it.
8. Query-only change on `/resume/:slug` skips title update → false positive: the title tracks the slug (watch on slug), unchanged by query.

## Noticed, not done
- No `scrollBehavior` on the router: a navigation from a scrolled page keeps the scroll offset; `focus()` then scrolls the h1 into view, possibly under the sticky header (review 4). Candidate follow-up issue.
- Focus target is `document.querySelector('h1')`; a future second h1 (e.g. in a header) would need a marker attribute (review 3).

## Dead ends
- Spec mocks `() => ({ default: {} })` → vitest `No "__vccOpts" export is defined`, then `No "beforeRouteEnter" export`; fixed with `{ __esModule: true, default: {} }` so vue-router unwraps the module.
