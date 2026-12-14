# doctrine/features/INDEX.md — feature docs

> One row per feature. Look a feature up here by area/files, then open
> only that one doc. `status`: `draft` = not yet confirmed (intent, not
> truth) · `verified` = a SEALED node implemented it, or the operator
> confirmed a backfilled doc (every open question answered).
> Every `<slug>.md` here uses the format below exactly — whoever writes
> it (analyst, or another agent doing a bulk backfill: always `Status:
> draft`, `Source: backfill from code`).

| Feature | Doc | Status | Area / anchors | Issues |
|---|---|---|---|---|
| Sign in, register, sign out, route guard | auth-login.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/auth-login-spec.md` | auth / `src/pages/auth/PageLogin.vue`, `PageRegister.vue`, `src/services/auth.ts`, `src/stores/auth.ts`, `src/routers/index.ts` | #422, #424, #425, #426, #427, #428, #528, #529, #535 |
| Forgot / reset password | auth-password-reset.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/auth-password-reset-spec.md` | auth / `src/pages/auth/PageForgotPassword.vue`, `PageResetPassword.vue` | #61, #422, #429, #430 |
| Home overview | home-overview.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/home-overview-spec.md`; Behavior #4 (#440) verified by `evidence/verifier/2026-11-24/issue-440-cv-skills-languages-seal.md` | home / `src/pages/home/PageHome.vue`, `src/composables/useProfileCompletion.ts` | #59, #403, #440, #455 |
| Public resume share link | public-resume.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/public-resume-spec.md` | public / `src/pages/public/PagePublicResume.vue`, `src/components/cv/CvResumeLayout.vue` | #56, #116, #117, #119, #182, #440, #442, #453, datvt243/resume-nodejs-api#399, datvt243/resume-nodejs-api#413 |
| Personal information, social links, public link + QR | personal-information.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/personal-information-spec.md` | dashboard / `src/pages/dashboard/PageInformation.vue`, `src/models/information.model.ts` | #63, #116, #117, #119, #182, #432, #433, #434, #436 |
| General information (job preferences) | general-information.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/general-information-spec.md` | dashboard / `src/pages/dashboard/PageGeneralInformation.vue`, `src/models/generalInformation.model.ts` | #403, datvt243/resume-nodejs-api#362 |
| Skills | cv-skills.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/cv-skills-spec.md` | dashboard / `src/pages/dashboard/PageSkills.vue`, `src/components/PickedSkills.vue` | #437, #438, #439, #440, #489 |
| Foreign languages | cv-languages.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/cv-languages-spec.md` | dashboard / `src/pages/dashboard/PageLanguages.vue` | #438, #440, #441 |
| Timeline sections: Experience, Education, Project | cv-timeline-sections.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/cv-timeline-sections-spec.md` | dashboard / `src/pages/dashboard/Page{Experience,Education,Project}.vue`, `src/composables/useManualOrder.ts` | #57, #60, #410, #400, #401, #402, #406, #442, #443, #444, #445, #446, #559, datvt243/resume-nodejs-api#361, datvt243/resume-nodejs-api#413, datvt243/resume-nodejs-api#414 |
| Simple list sections: Award, Certificate, Reference | cv-simple-sections.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/cv-simple-sections-spec.md` | dashboard / `src/pages/dashboard/Page{Award,Certificate,Reference}.vue` | #60, #446, #447, datvt243/resume-nodejs-api#414 |
| CV profiles (named variants) | cv-profiles.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/cv-profiles-spec.md`; Behavior 6–11 (#448) verified by `evidence/verifier/2026-11-26/issue-448-owner-export-profile-seal.md` | dashboard / `src/pages/dashboard/PageProfile.vue`, `src/composables/useActiveProfile.ts` | #116, #448, #449, datvt243/resume-nodejs-api#400 |
| CV preview, theme, language and export (incl. Download CV) | cv-preview-export.md | verified (Behavior 1–9) — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/cv-preview-export-spec.md`; Behavior 10–17 (#408, #452) verified by `evidence/verifier/2026-11-23/issue-408-452-download-overlay-menu-seal.md`; Behavior 18–23 (#440 Skills + Languages on the layout) verified by `evidence/verifier/2026-11-24/issue-440-cv-skills-languages-seal.md`; Behavior 24–31 (#407 A4 sheet preview) verified by `evidence/verifier/2026-11-25/issue-407-preview-a4-sheet-seal.md`; Behavior 32–37 (#516 Export JSON skills + languages) verified by `evidence/verifier/2026-11-25/issue-516-export-json-skills-languages-seal.md`; Behavior 38–43 (#531 empty-CV notice) verified by `evidence/verifier/2026-11-29/issue-531-preview-empty-notice-seal.md` | dashboard / `src/pages/dashboard/PagePreview.vue`, `src/composables/useDownloadCv.ts`, `useCvTheme.ts`, `useCvLang.ts`, `src/utilities/jsonResume.ts` | #55, #116, #119, #182, #407, #408, #440, #448, #451, #452, #516, #531 |
| Job applications tracker | job-applications.md | verified — verified by `evidence/verifier/2026-11-25/issue-423-application-accepted-status-seal.md` (#423 Behavior 7-9); 1-6 confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/job-applications-spec.md` | dashboard / `src/pages/dashboard/PageApplication.vue`, `src/models/application.model.ts` | #423, #427, #447, #448, #450, datvt243/resume-nodejs-api#400, datvt243/resume-nodejs-api#410 |
| Import CV (LinkedIn export, PDF, JSON Resume) | import-cv.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/import-cv-spec.md` | dashboard / `src/pages/dashboard/PageImportLinkedin.vue`, `src/utilities/jsonResume.ts` | #457 |
| ATS check | ats-check.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/ats-check-spec.md` | dashboard / `src/pages/dashboard/PageAtsCheck.vue`, `src/types/ats.type.ts` | #159, #448, #461, datvt243/resume-nodejs-api#400, datvt243/resume-nodejs-api#406, datvt243/resume-nodejs-api#407 |
| Visit analytics | cv-visits.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/cv-visits-spec.md` | dashboard / `src/pages/dashboard/PageVisits.vue`, `src/composables/useVisits.ts`, `useVisitStats.ts` | #454, #455, #456, #489, datvt243/resume-nodejs-api#396 |
| Account settings and app language | account-settings.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/account-settings-spec.md` | dashboard / `src/pages/dashboard/PageAccountSettings.vue`, `src/i18n/index.ts` | #63, #182, #431, #460, #489, datvt243/resume-nodejs-api#412 |
| App dark / light theme | app-theme.md | verified — confirmed by operator 2026-11-07, see `evidence/analyst/2026-11-07/app-theme-spec.md` | shell / `src/composables/useTheme.ts`, `src/pages/_layouts/Header.vue` | #62 |
| Gross ↔ Net salary calculator (tool) | salary-calculator.md | verified | dashboard / new `/dashboard/salary-calculator`, `src/pages/_layouts/LayoutDefault.vue`, `src/models/generalInformation.model.ts` | #404, #509 |
| Form / settings section layout (FormSection stacked header) | page-form-layout.md | verified | shared UI / `src/components/global/FormSection.vue`, `DESIGN.md` §4.3 | #538 |
| API error feedback (error toast, load-failure panel + retry) | api-error-feedback.md | draft | shared / `src/services/base.ts`, `src/services/axios.ts`, `src/components/global/LoadingGate.vue`, `src/composables/useCandidate.ts`, `src/i18n/index.ts` | #530 |
| Mobile touch targets: list row actions + chip remove | mobile-touch-targets.md | verified | shared UI / `src/components/global/ItemActions.vue`, `src/pages/dashboard/PageSkills.vue`, `src/components/PickedSkills.vue`, `src/components/GroupTags.vue`, `src/pages/dashboard/PageApplication.vue` | #532 |
| Form submit: Enter submits, Save always enabled, focus first error (VeeForm) | form-submit.md | verified | shared forms / `src/components/veevalidate/VeeForm.vue`, `src/pages/auth/PageLogin.vue`, `DESIGN.md` §4.3 | #528 |
| Per-route tab title + focus page heading on navigation | page-title-focus.md | verified — verified by evidence/verifier/2026-12-06/issue-533-page-title-focus-seal.md | shell / `src/routers/index.ts`, `src/components/global/Heading.vue`, `src/pages/home/PageHome.vue`, `src/pages/public/PagePublicResume.vue`, `src/pages/notFound/NotFound.vue`, `index.html` | #533 |
| UI copy: field-specific required errors, one name per action | ui-copy-consistency.md | verified — verified by evidence/verifier/2026-12-06/issue-534-ui-copy-consistency-seal.md | shared copy / `src/types/model.type.ts`, `src/models/*.model.ts`, `src/components/Modal.vue`, `src/components/PickedSkills.vue`, `src/pages/dashboard/PagePreview.vue`, `src/pages/dashboard/PageAtsCheck.vue`, `src/pages/dashboard/PageApplication.vue`, `src/pages/_layouts/Header.vue`, `src/pages/home/PageHome.vue` | #534 |
| UX polish: footer credit, public-link label, Frm* attribute leak + date-picker aria-invalid, Home Views KPI time frame + mobile KPI grid | ux-polish-537.md | verified — verified by `evidence/verifier/2026-12-07/issue-537-ux-polish-seal.md` | shared UI / `src/pages/_layouts/Footer.vue`, `src/pages/dashboard/PageInformation.vue`, `src/components/veevalidate/part/Frm*.vue`, `src/pages/home/PageHome.vue` | #537 |
| UX polish 569: timeline end-date default, Joi detail toast, confirm-password placeholder, public not-found title, Home salary unit | ux-polish-569.md | verified — verified by `evidence/verifier/2026-12-14/issue-569-ux-polish-seal.md` | shared UI / `src/types/model.type.ts`, `src/models/experience.model.ts`, `src/services/base.ts`, `src/components/veevalidate/part/FrmPwd.vue`, `src/pages/public/PagePublicResume.vue`, `src/utilities/index.ts` | #569 |

## Doc format — `doctrine/features/<slug>.md`
~~~markdown
# <Feature name>

- Status: draft | verified — verified by `<verdict note path>` | verified —
  confirmed by operator <date>, see `<analyst note path>`
- Source: feature request | backfill from code
- Issues: #<n>[, #<n>...]
- Anchors: `<path>`, `<path>` (real paths, grep-confirmed; only files
  holding THIS feature's behavior — never shared registries every feature
  touches: route index, barrel `index.ts`, swagger/openapi config, locale
  files. They make `/hub-health` flag the doc stale on every unrelated feature)
- Last verified: <short sha of HEAD when the doc was last confirmed
  against the code> | - (draft). `/hub-health` flags the doc stale when
  an anchor changed after it in a commit that didn't touch this doc

## Goal
<1-3 lines: who needs this and why>

## Behavior
<numbered, observable rules: "when X, the system does Y". This is the
spec a fix is checked against.>

## Acceptance criteria
<each one measurable: a test command from doctrine/MEMORY.md, or an exact
observable result. Copied onto the diagram node by pick_next.>

## Edge cases
<input/state → expected result>

## Out of scope
<what this feature deliberately does NOT do>

## Open questions
<none, or each question + the operator's answer once given>

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
~~~
