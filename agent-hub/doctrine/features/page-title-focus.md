# Page title per route + focus the page heading on navigation

- Status: verified — verified by agent-hub/evidence/verifier/2026-12-06/issue-533-page-title-focus-seal.md
- Source: feature request
- Issues: #533
- Anchors: `src/routers/index.ts`, `src/components/global/Heading.vue`, `src/pages/home/PageHome.vue`, `src/pages/public/PagePublicResume.vue`, `src/pages/notFound/NotFound.vue`, `index.html`
- Last verified: ea464d3

## Goal
Today `document.title` is "Resume API" on every route and focus stays on the
clicked link after navigation. Open tabs and history entries can't be told
apart, and screen-reader users get no page-change announcement (WCAG 2.4.2,
UX audit 2026-11-26). Every page gets its own translated tab title, and a
navigation moves focus to the new page's `h1`.

## Behavior
1. Every route that renders a page `h1` sets the tab title to
   `<page h1 text> · Resume`, built from the same i18n key the page's `h1`
   uses (one source, so title and heading never disagree). This covers: `/`
   (sr-only h1 `nav.overview`), the 18 `/dashboard/*` children, `/login`,
   `/register`, `/forgot-password`, `/reset-password`,
   `/confirm-email-change`. The separator and suffix come from an i18n
   message with a `{page}` param, not string concatenation (CLAUDE.md i18n).
2. When the UI language is switched (header VI | EN or Account settings),
   the current tab title re-renders in the new language immediately, without
   a navigation.
3. Pages without an `h1` (answered Q1):
   - 404 (catch-all): title `<notFound.title> · Resume` (VI `Không tìm
     thấy trang · Resume`, EN `Page not found · Resume`). Focus is not moved.
   - Public CV `/resume/:slug`: while loading, title `Resume`; when the CV
     is not found, `<publicResume.notFound> · Resume` (VI `Không tìm thấy
     hồ sơ · Resume`, EN `Profile not found · Resume` — #569, see
     `ux-polish-569.md` #4); once loaded, `<candidate full name> · Resume`, the full
     name built like `CvResumeLayout`'s `fullName` (`firstName lastName`,
     trimmed); empty name → `Resume`. The name is CV content, not
     translated. Focus is not moved. The CV name stays an `h2`.
3a. A route with no title of its own (the bare `/dashboard` parent) shows
   `Resume`. The static
   `index.html` `<title>` matches that fallback, so the tab doesn't show
   "Resume API" before the app boots.
4. After an in-app navigation to a different path (`to.path !== from.path`), once
   the new page has rendered, keyboard focus is on that page's `h1`. The
   `h1` is focusable by script only (`tabindex="-1"`): it is not added to
   the Tab order, and the next Tab press continues from the heading into the
   page content.
5. A navigation that changes only the query or hash on the same path
   (e.g. `PageSkills` tab switch `?tab=…` via `router.replace`) changes
   neither focus nor the title: focus stays on the control the user used.
5a. First page load (refresh, bookmark, emailed link): the title is set
   (Behavior 1-3), but focus is NOT moved to the `h1` (answered Q2).
6. Focus moves to the heading only when the page has one; if the new page
   renders no `h1`, focus is left where the browser puts it (no error).
7. Focusing the heading doesn't force a visible focus ring after a mouse or
   touch navigation, and no rule removes focus outlines globally
   (DESIGN.md: never `outline: none` without a replacement).

## Acceptance criteria
1. `npm run test` passes, and includes a spec that, for at least one
   dashboard route and one auth route, navigates the router and asserts
   `document.title === '<translated h1 text> · Resume'` in `vi`, then
   switches `uiLang` to `en` and asserts the English title without a new
   navigation (Behavior 1, 2).
2. Same spec (or a component spec): after a path navigation the page's `h1`
   is `document.activeElement`; after a query-only `router.replace` on the
   same path, `document.activeElement` is unchanged (Behavior 4, 5).
3. `npm run build` and `npm run lint` exit 0; `npm run typecheck` count is
   at or below the MEMORY.md baseline (75) with no new error in changed
   files.
4. Live check on `npm run dev` (http://localhost:5173), QA account: clicking
   each of the 18 dashboard sidebar links gives a distinct tab title equal
   to that page's h1 text + ` · Resume`; `document.activeElement.tagName`
   is `H1` after each click; switching VI → EN updates the title in place.
5. Public CV: on `/resume/<slug>` of a public QA account, the title reads
   `Resume` while the skeleton shows and `<first> <last> · Resume` after it
   loads; an unknown slug stays `Resume`; `document.activeElement` is
   `BODY` (not moved). 404 (`/#/nope`): title `Không tìm thấy trang ·
   Resume` (VI). Reloading a dashboard URL: title correct,
   `document.activeElement` is `BODY`, not the h1.
6. Every new i18n key exists in both `vi` and `en` in `src/i18n/index.ts`.

## Edge cases
- Guard redirect (signed-out user opens a dashboard URL → `/login`): title
  and focus are the login page's.
- Login success → redirect into the dashboard (layout switches
  `LayoutAuth` → `LayoutDefault`): title and focus are the target page's.
- Mobile drawer (< 1024px): clicking a nav link closes the drawer (existing
  `watch(route.path)` in `LayoutDefault.vue`) and focus lands on the new
  page's h1, not inside the hidden drawer.
- Lazy-loaded route components: the h1 does not exist yet when
  `router.afterEach` fires; focus must wait until it is rendered (Behavior
  4 says "once the new page has rendered").
- Pages whose list content waits on `LoadingGate`: the h1 sits outside the
  gate on every dashboard page, so it is present on first render.
- Same link clicked again (same path): nothing changes.

## Out of scope
- Adding an `h1` to pages that have none (404, public CV).
- A live-region announcer, skip link, or scroll-restoration changes.
- Title for document/record detail modals.
- Changing the sidebar brand text "Resume API".

## Open questions
1. Pages with no h1 (public CV, 404): title + focus? — Answer (operator,
   2026-12-06): 404 → `notFound.title · Resume`, no focus move; public CV →
   `<candidate full name> · Resume` once loaded, `Resume` while loading/not
   found, no focus move. → Behavior 3.
2. Focus on first page load? — Answer (operator, 2026-12-06): only on in-app
   navigation; title is set on first load too. → Behavior 5a.

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-12-06 | Draft spec | #533 UX audit: per-route title + heading focus | - |
| 2026-12-06 | Operator answers Q1, Q2 folded in (Behavior 3, 5a, AC 5) | round 2 | - |
| 2026-12-14 | Behavior 3: public CV not-found title → `Không tìm thấy hồ sơ · Resume` (supersedes Q1's `Resume` for that state) | #569 Q5, operator 2026-12-14 | - |
