# Analyst spec — #569 UX/copy polish (QC 2026-12-12)

- Task (verbatim title): [QC][P4] Small UX/copy polish from QC 2026-12-12 (future end-date default, raw Joi toast, "nhập nhập" placeholder, …)
- Mode: spec (label `enhancement`), branch `fix/issue-569-small-ux-copy` @ fff4bf7
- Doc: `doctrine/features/ux-polish-569.md` (new umbrella doc, precedent `ux-polish-537.md`; INDEX row added). Status draft.
- Outcome: round 1 needs_input (6 questions, Q5 contradicted verified `page-title-focus.md` #3) → round 2 spec_ready after operator answers

## Sources read
doctrine/features/INDEX.md, cv-timeline-sections.md (#2, Q5, #565 changelog), api-error-feedback.md (#1–11), page-title-focus.md (#3, Q1), home-overview.md (#2), general-information.md (#5), PROJECT.md (Trap: mocked save specs / #565), MEMORY.md (commands).

## Code map
- `src/types/model.type.ts:134-168` — `defaultDateStartEnd`: end date default = next month, `required().min(startDate)`; used by Education, Project, Certificate.
- `src/models/experience.model.ts:11-16,120-141` — own next-month `_defaultEndDate`; endDate `nullable`, `isCurrent` checkbox.
- `src/models/certificate.model.ts:27-28` — uses the helper + `isNoExpiration`.
- `src/pages/dashboard/PageExperience.vue:70-74` — omits endDate when current, else `+new Date(val.endDate)` (empty → 0).
- `src/services/base.ts:110-145` — `_helper.error`: pushes `- ${mess?.message ?? mess}` per detail (raw Joi text).
- `src/components/veevalidate/part/FrmPwd.vue:36-39` — placeholder = `common.pleaseEnter` + lowercased label.
- `src/pages/auth/PageRegister.vue:47-56`, `src/pages/auth/PageResetPassword.vue:42-49`, `src/pages/dashboard/PageAccountSettings.vue:87-95` — confirm-password field configs (label `auth.confirmPassword`).
- `src/routers/index.ts:186-188` — `setPageTitle`; `src/pages/public/PagePublicResume.vue:63-104` — calls `setPageTitle()` (bare `Resume`) then sets notFound.
- `src/utilities/index.ts:149-156` — `formatSalaryRange` (only caller `src/pages/home/PageHome.vue:43`); `FrmCurrency.vue:35` prefix `VND `.
- i18n: `common.pleaseEnter` (vi :70), `auth.confirmPassword` (:132/:743), `publicResume.notFound` (:610/:1221), `home.salaryFrom/To` (:467/:1078).

## Questions + answers (operator, 2026-12-14, relayed by coordinator — all recommended options)
1. End date default → (a) empty; required only when "current" unchecked.
2. Certificate in scope → (a) yes; "no expiration" acts as "current".
3. One-month entry → (a) API-repo issue to accept `endDate >= startDate`; no frontend change. Not filed by the analyst — listed as follow-up in the doc's Out of scope.
4. Toast details → (a) `- <field label>: <generic invalid text>` via `field.<last path segment>` when the key exists, else generic text (new keys `error.invalidField`, `error.invalidValue`).
5. Public not-found title → (a) `Không tìm thấy hồ sơ · Resume` / `Profile not found · Resume`; `doctrine/features/page-title-focus.md` Behavior 3 + Changelog updated.
6. Salary unit → (a) `VND/tháng` / `VND/month` (`home.salaryUnit`).
Wording of new keys (`error.invalidField/invalidValue`, `auth.confirmPasswordPlaceholder`) chosen by the analyst within the answered options.

## Follow-up (operator/implementer)
- File datvt243/resume-nodejs-api issue: accept `endDate >= startDate` (one-month entries).
- Education/Project/Certificate save paths: confirm they omit `endDate` when "current"/"no expiration" is checked (only `PageExperience.vue:72` was read); live POST per PROJECT.md Trap.

## Isolation proof
Spawned as a fresh analyst subagent with only the issue text and bundle paths; no implementer reasoning or diff seen. Read code read-only; wrote only this note, the feature doc and its INDEX row.
