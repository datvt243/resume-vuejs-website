# UI copy: field-specific required errors, one name per action

- Status: verified — verified by evidence/verifier/2026-12-06/issue-534-ui-copy-consistency-seal.md
- Source: feature request
- Issues: #534
- Anchors: `src/types/model.type.ts`, `src/models/part/index.ts`, `src/components/Modal.vue`, `src/components/PickedSkills.vue`, `src/pages/dashboard/PagePreview.vue`, `src/pages/dashboard/PageAtsCheck.vue`, `src/pages/dashboard/PageApplication.vue`, `src/pages/_layouts/Header.vue`, `src/pages/home/PageHome.vue`
- Last verified: 3546b47

## Goal
A user who leaves a required field empty is told which field to fill, not
just "Vui lòng nhập". The same action has one name everywhere, so users
don't wonder whether "Tải CV", "Tải PDF" and "Tải CV mẫu này" do different
things (DESIGN.md §5.5, §7).

## Behavior
1. When a required field in any model-driven form (every
   `models/*.model.ts` field, the `PageSkills` / `PageLanguages` field
   configs, the shared parts in `types/model.type.ts` and
   `models/part/index.ts`, incl. conditional `.when(...)` required) is left
   empty and the form is validated, the error under that field names the
   field by its own label.
2. Typed fields (text, textarea, number, currency, phone, ckediter) use the
   new key `validation.requiredField`: VI "Vui lòng nhập {field}", EN
   "{field} is required".
3. Select, date and month-picker fields (`type: 'select' | 'date'`, incl.
   `monthPicker`) and radio fields use the new key
   `validation.selectRequiredField`: VI "Vui lòng chọn {field}", EN
   "{field} is required".
4. Both are packed with `withParams(<key>, { field: <the field's label
   key> })`; `tr()` translates the label, so the message follows the
   VI | EN switch live. The label is inserted as-is (no lowercasing), e.g.
   "Vui lòng nhập Tên trường", "Vui lòng chọn Ngày bắt đầu".
5. A required field with no label keeps the generic `validation.required`
   / `validation.selectRequired` message (never "Vui lòng nhập undefined").
6. Messages that already name the field (`validation.emailRequired`,
   `passwordRequired`, `confirmPasswordRequired`, `profileNameRequired`)
   are unchanged.
7. Skill picker (`PickedSkills` modal — the only `Modal` that uses the
   default footer): the footer dismiss button reads "Hủy" / "Cancel"
   (`common.cancel`, secondary) instead of "Đóng" / "Close"; "Lưu" / "Save"
   is the primary button (`type="primary"`). One primary button in the
   modal.
8. Download the CV (server PDF via `useDownloadCv`): the header button,
   the header account-menu item (below `sm`), the Home button and the ATS
   check button all read "Tải CV" / "Download CV". ATS loses "mẫu này" —
   the template comes from the segmented control next to it.
9. Applications row download button: short label (`title`) reads "Tải CV"
   / "Download CV" instead of "Tải PDF" / "Download PDF".
10. Preview's print button reads "In CV" / "Print CV" and still calls
    `window.print()` (browser print dialog); its behavior is unchanged.
11. Nav item for Preview reads "Xem trước CV" / "Preview CV" instead of
    "Xem trước / Xuất PDF" / "Preview / Export PDF".
12. Everything else that says "Đóng" stays: modal header X `aria-label`,
    `swal.lib.js` `requireGeneralInformation` dialog, `PageLanguages` edit
    toggle.

## Acceptance criteria
1. `npm run test` passes, with `src/models/project.model.spec.ts:22` and
   `src/models/generalInformation.model.spec.ts:32-33` updated to the new
   messages, plus at least one new assertion that `tr()` of the required
   error of a labelled typed field equals "Vui lòng nhập <VI label>" in VI
   and "<EN label> is required" in EN, and one for a select/date field
   equal to "Vui lòng chọn <VI label>".
2. `npm run build` and `npm run lint` exit 0; `npm run typecheck` error
   count ≤ 75 (baseline) with none in changed files.
3. `validation.requiredField` and `validation.selectRequiredField` exist in
   both `vi` and `en` in `src/i18n/index.ts`; every changed key exists in
   both locales.
4. `grep -rn "required(_mesRequired)" src` returns no line (every labelled
   required field uses a field-specific message).
5. Live (`npm run dev`, a QA account): Education → Thêm, clear the school
   name, click Lưu → error reads "Vui lòng nhập " + the school-name label;
   a cleared required select shows "Vui lòng chọn " + its label; switch UI
   to EN → same errors read "<label> is required" with the English labels.
6. Live: Skills → open the main-skills picker → footer shows "Hủy"
   (secondary) and "Lưu" (primary, accent fill); no "Đóng" in the footer;
   header X `aria-label` is still "Đóng".
7. Live: header, header account menu (narrow viewport), Home and ATS check
   download buttons all read exactly "Tải CV" (VI) / "Download CV" (EN);
   Applications row download `title` reads "Tải CV"; Preview button reads
   "In CV" and opens the print dialog; nav item reads "Xem trước CV".
8. `grep -n "Tải CV mẫu này\|Xuất PDF / In\|Xem trước / Xuất PDF" src/i18n/index.ts`
   returns nothing.

## Edge cases
- `withEnglish` EN sibling fields are `notRequired()` — never show a
  required error; unchanged.
- Labels that are themselves `withParams(...)` (e.g. `form.englishField`):
  `tr` translates string params recursively; message must still read
  correctly.
- Conditional required fields (project `experienceId` when type is
  company; experience company/position when not a career break) get the
  field-specific message.
- `useProfileCompletion` detects required fields from the yup test name /
  `optional`, not the message — must keep working (Home completion %).
- Currency field (salary): empty input is transformed to `undefined` so
  `required()` fires — the new message must still appear, not `typeError`.

## Out of scope
- Rewording other validation messages (min/max, format, typeError).
- Changing what any download / print button does — labels only.
- The Applications download `aria-label` ("Tải PDF theo profile") and
  other "Đóng" uses (Behavior 12).
- DESIGN.md text changes.

## Open questions
All answered by the operator 2026-12-06 (recommended options):
1. Download naming → header/Home/ATS "Tải CV" / "Download CV"; Preview
   "In CV" / "Print CV", keeps the print dialog. (Behavior 8, 10)
2. Two keys: `requiredField` for typed fields, `selectRequiredField` for
   select/date/month/radio. (Behavior 2-3)
3. Label as-is, no lowercasing; VI "Vui lòng nhập {field}" / "Vui lòng
   chọn {field}", EN "{field} is required" for both. (Behavior 2-4)
4. "Đóng" → "Hủy" only in the skill picker footer; "Lưu" primary there.
   (Behavior 7, 12)
5. Applications "Tải PDF" → "Tải CV"; nav "Xem trước / Xuất PDF" → "Xem
   trước CV" / "Preview CV". (Behavior 9, 11)

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-12-06 | Draft spec, 5 open questions answered by operator | Issue #534 (UX audit 2026-11-26) | - |
