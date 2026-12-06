# Analyst spec — issue #534 UI copy consistency

## Task (verbatim)
GitHub issue #534 "Copy: field-specific required errors and one name per action" (enhancement).
Validation: required fields say only "Vui lòng nhập", with no field name or hint. DESIGN.md §5.5 says errors should explain how to fix the problem. Use `withParams('validation.requiredField', { field })` with the label key the model already has.
Same action, different names (DESIGN.md §7): Download the CV: "Tải CV" (header, Dashboard), "Xuất PDF / In" (Preview), "Tải CV mẫu này" (ATS check). Cancel: "Hủy" in forms, "Đóng" in the skill picker. "Lưu" is a secondary button in the picker but primary everywhere else.
Acceptance: required-field errors name the field. One verb per action across the app. "Lưu" is primary in the picker.

## Doc
`doctrine/features/ui-copy-consistency.md` (new, draft; no existing INDEX row covers cross-cutting copy). INDEX row added.

## Sources read
agent-hub manifest/SOUL/spec_feature, doctrine/MEMORY.md, domains/PROJECT.md (grep), features/INDEX.md, features/form-submit.md (head), DESIGN.md §5.3, §5.5, §7, src/i18n/index.ts, src/types/model.type.ts, src/models/*.model.ts (grep), src/models/*.spec.ts (grep), src/components/Modal.vue, src/components/PickedSkills.vue, src/components/global/Button.vue, src/composables/useProfileCompletion.ts, src/lib/swal.lib.js, src/pages/dashboard/{PagePreview,PageAtsCheck,PageSkills,PageLanguages}.vue, src/pages/_layouts/Header.vue, src/pages/home/PageHome.vue.

## Code map
- src/i18n/index.ts:165-166 (vi `validation.required`/`selectRequired`), :770-771 (en) — add `requiredField` here.
- src/i18n/index.ts:1243-1256 — `withParams` / `tr` (tr translates string params recursively).
- src/i18n/index.ts:17, :622 `header.downloadCv`; :511, :1116 `ats.downloadTemplate`; :594, :1199 `preview.exportPdf`; :49, :654 `nav.preview`; :337-338, :942-943 application downloadPdf.
- src/types/model.type.ts:31 `_mesRequired`; :76-83 defaultDescription; :127 defaultDate; :148-158 start/end date; :197 defaultPhone.
- `const _mesRequired = 'validation.required'` duplicated in: src/models/{information,reference,project,education,generalInformation,certificate,award,application,experience}.model.ts:11-12, src/models/part/index.ts:2, src/pages/dashboard/PageSkills.vue:22 (uses :181-206), PageLanguages.vue:28 (uses :34, :47). ~50 `.required(_mesRequired)` call sites.
- src/models/project.model.spec.ts:22 and generalInformation.model.spec.ts:32-33 assert `'validation.required'` — will need updating.
- src/composables/useProfileCompletion.ts:31-40 detects required via yup describe (test name / optional), not the message — unaffected.
- src/components/veevalidate/part/Frm*.vue render `tr(errorMessage)` — no change needed.
- src/components/Modal.vue:189-192 default footer "Đóng" (`common.close`) secondary; only PickedSkills uses the default footer (all other Modals pass is-hidden-footer).
- src/components/PickedSkills.vue:116-118 footer `<Button :text="common.save">` (Button default type = secondary, Button.vue:10).
- src/pages/dashboard/PagePreview.vue:78-80 handlePrint = window.print(); :163 button `preview.exportPdf`.
- src/pages/dashboard/PageAtsCheck.vue:86-94 download button `ats.downloadTemplate` (useDownloadCv).
- src/pages/_layouts/Header.vue:120-139, src/pages/home/PageHome.vue:211-220 `header.downloadCv`.

## Questions + answers
Five open questions in the doc (download labels incl. Preview print; nhập vs chọn wording; VI/EN text + casing; scope of Đóng→Hủy; nav.preview + application "Tải PDF"). Unanswered → needs_input.

## Isolation proof
Spawned as a fresh analyst subagent with only the issue text and the bundle path; no implementer reasoning or prior diff seen. All anchors grep-confirmed in this run at HEAD 3546b47.

## Answers (operator, 2026-12-06, relayed by coordinator) — all recommended options
1. Header/Home/ATS → "Tải CV" / "Download CV"; Preview → "In CV" / "Print CV", keeps print dialog.
2. Two keys: `validation.requiredField` (typed) / `validation.selectRequiredField` (select/date/month/radio).
3. Label as-is; VI "Vui lòng nhập {field}" / "Vui lòng chọn {field}"; EN "{field} is required" for both.
4. "Đóng" → "Hủy" only in skill picker footer; "Lưu" primary there.
5. Applications "Tải PDF" → "Tải CV"; nav "Xem trước / Xuất PDF" → "Xem trước CV" / "Preview CV".
Doc finalized as Behavior 1-12 + criteria 1-8; outcome spec_ready. Extra check this pass: field types in use (select 13, date 9, no radio) via grep.
