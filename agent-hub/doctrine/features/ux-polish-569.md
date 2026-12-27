# UX polish 569: timeline end-date default, Joi detail toast, confirm-password placeholder, public not-found title, salary unit

- Status: verified — verified by `evidence/verifier/2026-12-14/issue-569-ux-polish-seal.md`
- Source: feature request
- Issues: #569
- Anchors: `src/types/model.type.ts`, `src/models/experience.model.ts`, `src/models/certificate.model.ts`, `src/pages/dashboard/PageExperience.vue`, `src/pages/dashboard/PageEducation.vue`, `src/pages/dashboard/PageProject.vue`, `src/pages/dashboard/PageCertificate.vue`, `src/services/base.ts`, `src/components/veevalidate/part/FrmPwd.vue`, `src/pages/auth/PageRegister.vue`, `src/pages/auth/PageResetPassword.vue`, `src/pages/dashboard/PageAccountSettings.vue`, `src/pages/public/PagePublicResume.vue`, `src/utilities/index.ts`, `src/pages/home/PageHome.vue`
- Last verified: 2644d60

## Goal
Five small findings from the 2026-12-12 QC pass. None blocks a workflow,
but each one shows the user something wrong or odd: a future end date
saved without noticing, English Joi text in a Vietnamese toast, a doubled
"nhập nhập", a vague tab title, a salary with no unit. Related docs:
`cv-timeline-sections.md` (#2, #5–#7), `api-error-feedback.md` (#2),
`auth-login.md` / `auth-password-reset.md` / `account-settings.md`,
`page-title-focus.md` (#3), `home-overview.md` (#2).

## Behavior
1. **End-date default** (Q1, Q2). In the add form of Experience, Career
   break, Education, Project and Certificate, End date starts **empty**
   (no next-month default) and the "current" checkbox (Experience
   `isCurrent`, Education `isCurrent`, Project `isWorking`, Certificate
   `isNoExpiration`) starts unchecked, as today. Start date keeps today's
   default.
   a. End date is required only while the "current" box is unchecked.
      Unchecked + empty End date → the field shows the existing required
      error (`requiredMsg('field.endDate', true)`) and no request is sent.
      End date before Start date, or in the same month → the existing
      `validation.endAfterStart`, compared by calendar month (pick order
      never matters; matches the API's strict `greater` rule, #584).
   b. "Current" checked → End date may be empty and is left out of the
      request body (same rule as #565 / `cv-timeline-sections.md` #2, now
      also for Certificate's "no expiration"). Never sent as `null`, `0`
      or `NaN`.
   c. Edit and Duplicate keep the entry's stored dates.
2. **Validation-detail lines in the error toast** (Q4). The first line (the
   server's message, `api-error-feedback.md` rule 7) is unchanged. Each
   `error.details` entry `{ field, message }` (or legacy `errors`
   `{ <field>: message }`) becomes one line. (#580) When the error code is
   user-facing (same list as the first line) and the entry's `message` is non-empty and doesn't start with `"`, it is the API's own
   translated text (`translateJoiDetail`) → `- ` + that message as is (e.g.
   `- Email không đúng định dạng email`). Otherwise (empty, or raw Joi
   English like `"endDate" must be a number`) the line is built from the
   field name:
   - the field's last path segment (`items.3.company` → `company`) has an
     i18n key `field.<segment>` → `- ` + `t('error.invalidField', { label:
     t('field.<segment>') })`: VI `{label}: giá trị không hợp lệ`, EN
     `{label}: invalid value` (e.g. `- Ngày kết thúc: giá trị không hợp lệ`);
   - otherwise (no such key, no field, plain-string entry) → `- ` +
     `t('error.invalidValue')`: VI `Giá trị không hợp lệ`, EN `Invalid value`.
   Callers with their own `onError` field mapping (e.g. General information
   salary) are unchanged.
3. **Confirm-password placeholder.** The confirm-password field on
   Register (`repassword`), Reset password and Account settings → Change
   password shows a dedicated placeholder from the new key
   `auth.confirmPasswordPlaceholder`: VI `Vui lòng nhập lại mật khẩu`, EN
   `Re-enter your password`. The label (`auth.confirmPassword`) doesn't
   change. Other password fields keep the generated
   `common.pleaseEnter + label` placeholder.
4. **Public "profile not found" tab title** (Q5). When `/resume/<slug>`
   ends in the not-found state (no data, `success: false`, or request
   error), the tab title is `t('common.pageTitle', { page:
   t('publicResume.notFound') })`: VI `Không tìm thấy hồ sơ · Resume`, EN
   `Profile not found · Resume`. While loading → `Resume`; loaded → the
   candidate name, both unchanged. Same guard as the name: not set if the
   user already left that slug. `page-title-focus.md` Behavior 3 updated.
5. **Home salary unit** (Q6). The Home profile-card salary line ends with
   the unit from new key `home.salaryUnit`: VI `VND/tháng`, EN
   `VND/month`, after a space, for all forms: `25.000.000 – 30.000.000
   VND/tháng`, `25.000.000 VND/tháng` (from = to), `Từ 25.000.000
   VND/tháng`, `Đến 30.000.000 VND/tháng`. No salary → no line, as today.
   Built by interpolation (`{value} {unit}`-style keys or a key with
   `{value}`), never by concatenating translated fragments.
6. Every new string is an i18n key in both `vi` and `en`: 
   `auth.confirmPasswordPlaceholder`, `error.invalidField`,
   `error.invalidValue`, `home.salaryUnit` (or the reworded salary keys).

## Acceptance criteria
- `npm run test`, `npm run build`, `npm run lint` pass; `npm run typecheck`
  count ≤ baseline (MEMORY.md) and no new error in changed files.
- (#1) Model specs: the default value of `endDate` from
  `defaultDateStartEnd(true)` and from `experience.model.ts` is empty (not a
  number); validating `{ startDate: <ms>, endDate: <empty>, <current>: true }`
  passes and `{ ..., <current>: false }` fails with the `field.endDate`
  required message, for Education/Project/Certificate/Experience.
- (#1) Page save specs (`PageExperience`, `PageEducation`, `PageProject`,
  `PageCertificate`): saving with "current" checked and End date empty
  calls `updateDoc` with a body that has **no** `endDate` key.
- (#1, PROJECT.md Trap) Live with a QA account against the prod API: create
  one Education entry with "currently studying" and empty End date, and one
  Certificate with "no expiration" and empty End date → both 2xx; then
  delete them. Cite status codes in the evidence note.
- (#2) `npx vitest run src/services/base.spec.ts`: a 400 with `details:
  [{ field: 'items.3.company', message: 'Công ty là bắt buộc' }]` toasts
  `Dữ liệu không hợp lệ\n- Công ty là bắt buộc` (vi, #580); with `field:
  'email', message: '"email" must be a valid string'` → `- Email: giá trị
  không hợp lệ`; with `details: [{
  field: 'endDate', message: '"endDate" must be a number' }]` the toast
  contains `Ngày kết thúc: giá trị không hợp lệ` and not `must be`; with
  `field: 'zzz'` it contains `- Giá trị không hợp lệ`; legacy `errors: {
  company: 'Công ty là bắt buộc' }` → `- Công ty là bắt buộc`.
- (#3) A spec mounting `PageRegister.vue` finds the `repassword` input with
  placeholder `Vui lòng nhập lại mật khẩu` (vi) / `Re-enter your password`
  (en); the `password` input keeps `Vui lòng nhập mật khẩu` (vi). Live: no
  placeholder on Register, Reset password or Change password contains
  "nhập nhập".
- (#4) `npx vitest run src/pages/public/PagePublicResume.spec.ts`: a
  not-found response leaves `document.title === 'Không tìm thấy hồ sơ ·
  Resume'` (vi); a found one still gives `<name> · Resume`. Live:
  `#/resume/khong-ton-tai-xyz` → that tab title.
- (#5) `npx vitest run src/utilities/index.spec.ts`: Home salary text for
  (25000000, 30000000) in vi is `25.000.000 – 30.000.000 VND/tháng`; for
  (25000000, null) `Từ 25.000.000 VND/tháng`; (null, null) → `''`; en
  (25000000, 25000000) → `25,000,000 VND/month`.
- (#6) each new key appears exactly twice in `src/i18n/index.ts` (vi + en).

## Edge cases
- Experience empty End date + "current" unchecked: blocked by validation
  (#1a), so `+new Date(empty)` → `0` (`PageExperience.vue:73`) is never sent.
- Start month = end month (one-month entry): frontend allows it, API rejects
  (`endDate > startDate`) and the toast now reads `- Ngày kết thúc: giá trị
  không hợp lệ`. Fix belongs to the API repo (follow-up below); no
  frontend change (Q3).
- Unchecking "current" on an entry with empty End date → required error
  shows on submit, not silently filled.
- A detail with a numeric last segment (`items.3`) → generic line.
- UI language switched while on the public not-found page: the title is
  set once by the page and stays in the old language (same as the
  candidate name today). Accepted.
- Certificate entries already stored with an end date and "no expiration"
  checked: edit keeps the stored date; save leaves `endDate` out.

## Out of scope
- Backend changes. **Follow-up for operator/implementer (do not block):**
  file a datvt243/resume-nodejs-api issue to accept `endDate >= startDate`
  (one-month entries) — Q3.
- Translating server `details[].message` (translated ones are shown as is, raw Joi ones are replaced — #580).
- The salary anywhere other than the Home card; General information labels.
- Placeholders of fields other than confirm-password.

## Open questions
1. New-entry End date default → **Answer (operator 2026-12-14):** (a)
   empty; required only when "current" is unchecked. → Behavior 1.
2. Include Certificate → **Answer (operator 2026-12-14):** (a) yes, "no
   expiration" acts as "current". → Behavior 1.
3. One-month entry rejected by the API → **Answer (operator 2026-12-14):**
   (a) API-repo issue to accept `endDate >= startDate`; no frontend change.
   → Out of scope follow-up.
4. Detail lines in the toast → **Answer (operator 2026-12-14):** (a)
   `- <field label>: <generic invalid text>`, label via `field.<name>` when
   the key exists, else generic text only. → Behavior 2.
5. Public not-found title (contradicted `page-title-focus.md` #3) →
   **Answer (operator 2026-12-14):** (a) `Không tìm thấy hồ sơ · Resume` /
   `Profile not found · Resume`; that doc updated. → Behavior 4.
6. Salary unit → **Answer (operator 2026-12-14):** (a) `VND/tháng` /
   `VND/month`. → Behavior 5.

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-12-14 | Draft spec, 6 open questions | #569 | - |
| 2026-12-14 | Operator answers Q1–Q6 folded in (Behavior 1–6, AC) | #569 round 2 | - |
| 2026-12-27 | Behavior 2: show the API-translated detail message; field-label line only for empty/raw-Joi messages; `field.email` key added | #580, operator chose "server msg unless raw" | issue-580-error-toast-reason |
| 2026-12-25 | Behavior 1a: End-after-Start by calendar month, same month rejected | #584, operator: same month disallowed | issue-584-same-month-entry |
