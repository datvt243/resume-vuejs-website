# Analyst — spec — issue #533 page title + heading focus

## Task (verbatim)
Title: Set a document title per route and focus the page heading on navigation
Body: From the UX audit (2026-11-26), verified on all 18 dashboard routes.
Current: `document.title` is "Resume API" on every route, and focus stays where it was after navigation.
Impact: open tabs and browser history can't be told apart. Screen readers get no page-change announcement (WCAG 2.4.2).
Fix: in `router.afterEach`, set `document.title = t(<route title key>) + ' · Resume'` (i18n, updates on language switch), and move focus to the page `h1`.
Acceptance: each route has its own translated title. After navigation, focus is on the new page heading.

## Doc
`doctrine/features/page-title-focus.md` (new, Status: draft; INDEX row added). No existing doc covered router/title/focus.

## Sources read
doctrine/domains/PROJECT.md, doctrine/MEMORY.md, doctrine/features/INDEX.md, doctrine/features/form-submit.md (format), src/routers/index.ts, src/i18n/index.ts, src/components/global/Heading.vue, src/components/global/LoadingGate.vue, src/components/global/NoData.vue, src/App.vue, src/pages/_layouts/LayoutDefault.vue, src/pages/notFound/NotFound.vue, src/pages/public/PagePublicResume.vue, src/pages/dashboard/PageDashboard.vue, h1 grep over src/pages, DESIGN.md focus lines.

## Code map
- src/routers/index.ts:10-151 — route table (no names on `/`; 18 dashboard children; no meta title); 153-156 createWebHashHistory; 158-171 beforeEach guard, no afterEach yet.
- src/i18n/index.ts:26-51 — `nav.*` keys (most page h1s use these); 1217-1263 uiLang ref, `t`, watch(uiLang) sets locale + html lang (hook point for title re-render on language switch).
- src/components/global/Heading.vue:11-35 — level 1 renders `<h1>` inside `<header>`; no tabindex today.
- src/pages/home/PageHome.vue:92 — sr-only `<h1>{{ $t('nav.overview') }}</h1>` (not via Heading).
- h1 keys per page: PageInformation:245 nav.information · PageGeneralInformation:69 nav.generalInformation · PageSkills:214 nav.skills · PageLanguages:60 nav.languages · PageEducation:162 nav.education · PageExperience:163 crud.experience.title · PageProject:196 nav.project · PageAward:101 nav.award · PageCertificate:106 nav.certificate · PageReference:89 nav.reference · PageApplication:155 nav.application · PageImportLinkedin:184 nav.importCv · PageAtsCheck:76 ats.title · PageSalaryCalculator:83 salary.title · PageProfile:167 nav.cvProfile · PageVisits:117 visits.title · PagePreview:161 preview.title · PageAccountSettings:136 nav.accountSettings · PageLogin:61 auth.loginTitle · PageRegister:70 auth.registerTitle · PageForgotPassword:44 auth.forgotTitle · PageResetPassword:65 auth.resetTitle · PageConfirmEmailChange:57 auth.confirmEmailTitle.
- No h1: src/pages/notFound/NotFound.vue (NoData `<p>` title), src/pages/public/PagePublicResume.vue:104-120 (CvResumeLayout name is h2 at CvResumeLayout.vue:117), src/pages/dashboard/PageDashboard.vue (bare router-view).
- src/pages/dashboard/PageSkills.vue:47,52 — query-only `router.replace({ query: { tab } })` → afterEach fires; must not move focus.
- src/pages/_layouts/LayoutDefault.vue:38-45 — watch(route.path) closes mobile drawer; 150 `<main>`.
- index.html:7 — static `<title>Resume API</title>`.
- Heading sits outside LoadingGate on every dashboard page checked (Reference, Information, Experience, Education, AccountSettings, Profile, Languages, Award).

## Questions + answers
1. No-h1 pages (/resume/:slug, 404): title + focus? — operator (round 2): 404 → notFound.title · Resume, no focus; public CV → full name · Resume once loaded, Resume while loading/not found, no focus.
2. Focus h1 on first page load too? — operator (round 2): only in-app navigation; title set on first load too.

## Isolation proof
Fresh analyst spawn; got only the issue text + hub doctrine + read-only code. No implementer reasoning or diff seen; branch clean at ea464d3.

## Outcome
Round 1: needs_input. Round 2 (answers folded into Behavior 3, 5a, AC 5; extra anchor src/components/cv/CvResumeLayout.vue:81 fullName rule): spec_ready. Doc stays draft until SEAL.
