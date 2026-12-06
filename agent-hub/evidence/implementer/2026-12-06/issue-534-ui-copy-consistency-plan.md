# issue-534-ui-copy-consistency — implementer plan/evidence

- Node: `issue-534-ui-copy-consistency` (haven/diagrams/dev-loop.prime-mermaid.md, IN_PROGRESS)
- Issue: #534 https://github.com/datvt243/resume-vuejs-website/issues/534 (feat, label enhancement)
- Branch: `feature/issue-534-copy-field-specific` (off `staging` @ 3546b47, linked via `gh issue develop`)
- Task: "Copy: field-specific required errors and one name per action" (issue title + body)
- Status: sealed_pending_verifier

## Hub bytes before: 103172
## Feature doc: doctrine/features/ui-copy-consistency.md (draft, all 5 open questions answered by operator 2026-12-06)
Node acceptance = the doc's `## Acceptance criteria` 1-8 (pointer, evidence below in `## Acceptance`).

## Diff
- `src/types/model.type.ts` — new exported `requiredMsg(field?, select = false)` → `withParams('validation.requiredField' | 'validation.selectRequiredField', { field })`, falls back to `validation.required` / `validation.selectRequired` when no label (Behavior 5). Local `_mesRequired` removed; `defaultDescription`, `defaultDate`, `defaultDateStartEnd`, `defaultPhone` pass their own label (`props.label`, `_startLabel`, `_endLabel`).
- `src/models/{information,education,reference,project,experience,generalInformation,award,application,certificate}.model.ts`, `src/models/part/index.ts`, `src/pages/dashboard/PageSkills.vue`, `src/pages/dashboard/PageLanguages.vue` — every `.required(_mesRequired)` (and experience's `.required('validation.selectRequired')`) → `.required(requiredMsg(<the field's own label>[, true]))`; `true` for `type` select / date / radio / file (Behavior 2-3). Rewritten by a scratchpad script that read each field's sibling `label:` / `type:`; output listed in `## Command`. `generalInformation` `salary(yup)` helper now takes the label (`salary(yup, 'field.salaryDesiredFrom' | 'field.salaryDesiredTo')`).
- `src/pages/dashboard/PageSkills.vue:144` — rename-group Swal input validator: `t('validation.required')` → `t('validation.requiredField', { field: t('generalInfo.group') })` (same AC "required errors name the field", Swal input has no model label).
- `src/i18n/index.ts` — new `validation.requiredField` (vi "Vui lòng nhập {field}", en "{field} is required"), `validation.selectRequiredField` (vi "Vui lòng chọn {field}", en "{field} is required"); values changed: `nav.preview` → "Xem trước CV"/"Preview CV"; `crud.application.downloadPdfShort` → "Tải CV"/"Download CV"; `ats.downloadTemplate` removed (ATS reuses `header.downloadCv`); `preview.exportPdf` → "In CV"/"Print CV". `header.downloadCv` already "Tải CV"/"Download CV" (header, account menu, Home) — unchanged.
- `src/components/Modal.vue` — new prop `closeText` (default `'common.close'`), footer dismiss renders `t(props.closeText)`. Default unchanged, so the Education/Experience/Project view modals (which DO use the default footer — review finding 1; the analyst Code map was wrong there) keep "Đóng". Header X `aria-label` unchanged ("Đóng").
- `src/components/PickedSkills.vue` — `<Modal :close-text="skills.length ? 'common.cancel' : 'common.close'">` (Cancel only when there is a Save beside it — review finding 7); footer Save `<Button type="primary">`.
- `src/models/project.model.ts` (`type`), `src/models/experience.model.ts` (`careerBreakType`) — `oneOf([...values, ''])` so an empty select reaches `required()` and shows the field-specific message instead of the oneOf error (review findings 2-3; yup checks oneOf first: node probe `oneOf→req '' → inv`). One why-comment each.
- `src/pages/dashboard/PageAtsCheck.vue` — download button uses `header.downloadCv`; `ats.downloadTemplate` deleted from vi + en (review finding 6, one key per action).
- `src/pages/dashboard/PagePreview.vue` — print button icon `fa-download` → `fa-print` (it prints, label "In CV"; handler `handlePrint()` = `window.print()` unchanged).
- `src/plugins/initFontAwesomeIcon.js` — register `faPrint` (the icon-registry spec fails on an unregistered icon).
- Specs (locale tests reset via `afterEach(() => setUiLang('vi'))` — review finding 8): `src/models/experience.model.spec.ts` (empty careerBreakType → `validation.selectRequiredField`), `src/models/project.model.spec.ts` (+ empty `type` → `validation.selectRequiredField`; (old `'validation.required'` → `'validation.selectRequiredField'`; new describe: `tr()` of the experienceId required error = "Vui lòng chọn Kinh nghiệm liên kết" (vi) / "Linked experience is required" (en); `requiredMsg` no-label fallback), `src/models/generalInformation.model.spec.ts` (old messages → packed `validation.requiredField::{"field":"field.salaryDesired…"}`; new describe: `tr()` = "Vui lòng nhập Mức lương mong muốn (từ)" (vi) / "Desired salary (from) is required" (en)).

## Command
`npm run test` · `npm run build` · `npm run lint` · `npm run typecheck` (doctrine/MEMORY.md, repo root)
Rewrite map (scratchpad scan, label/type per site — 55 sites, 1 `NO LABEL` = generalInformation `salary` helper, done by hand): e.g. `education.model.ts:19 label='field.school' type=text`, `project.model.ts:36 label='field.linkedExperience' type=select`, `model.type.ts:148 label=_startLabel type=date`, `PageLanguages.vue:47 label='generalInfo.level' type=select`.

## Output (final run)
- `npm run test`: ` Test Files  72 passed (72)` / `      Tests  563 passed (563)` (after review fixes; first run 562)
- `npm run build`: `✓ built in 4.10s`
- `npm run lint`: `lint exit 0`
- `npm run typecheck`: `68` lines matching `error TS` (baseline 75); `grep -E "<every changed src file>"` on the error lines → no output (none in changed files)
- `grep -rn "required(_mesRequired)" src` → no output
- `grep -n "Tải CV mẫu này\|Xuất PDF / In\|Xem trước / Xuất PDF" src/i18n/index.ts` → no output
- `grep -n "requiredField\|selectRequiredField" src/i18n/index.ts` → `167: requiredField: 'Vui lòng nhập {field}'`, `168: selectRequiredField: 'Vui lòng chọn {field}'`, `774: requiredField: '{field} is required'`, `775: selectRequiredField: '{field} is required'`

## Manual (npm run dev :5173, Claude-started then stopped; debug Chrome :9888 via Playwright; `qa.full@example.com` only, no data writes — every form submit was invalid)
- Education → "Thêm học vấn", clear school + major, Lưu → `["Vui lòng nhập Tên trường","Vui lòng nhập Chuyên ngành"]`; `setUiLang('en')` in place → `["School is required","Major is required"]`.
- Project → Thêm, type = company, name cleared, Lưu → VI `"Vui lòng chọn Kinh nghiệm liên kết","Vui lòng nhập Tên dự án","Vui lòng nhập Vị trí","Vui lòng nhập Công nghệ sử dụng"`; EN `"Linked experience is required","Project name is required","Position is required","Technologies used is required"`. (Two bare "Vui lòng chọn" lines in the VI capture are the select placeholder option `common.pleaseSelect`, not errors.)
- Skills → "Chọn kỹ năng chính" picker: header X aria-label `["Đóng"]`; footer `[{"text":"Hủy","bg":"rgb(17, 17, 19)"},{"text":"Lưu","bg":"rgb(0, 208, 149)"}]` (secondary + accent-filled primary), no "Đóng" in footer.
- Re-check after review fixes (dev server restarted, then stopped): picker footer `["Hủy / rgb(17, 17, 19)","Lưu / rgb(0, 208, 149)"]`; Education eye → view modal footer `["Đóng / rgb(17, 17, 19)","Sửa / rgb(17, 17, 19)"]` (Behavior 12 kept).
- REOPEN round 1 (verifier `evidence/verifier/2026-12-06/issue-534-ui-copy-consistency-reopen.md`: AC7 gaps) — dev server restarted then stopped, `qa.full@example.com`:
  - Preview: `window.print` stubbed to a counter (a real print dialog blocks the CDP page), click "In CV" → `printCalls: 1`.
  - Narrow viewport 390×800, account menu opened → visible header items `["Nguyễn Văn Full","Mở menu tài khoản","Xem API","Tải CV","Đăng xuất","Xuất JSON Resume","In CV"]`.
  - Applications: created a temporary row (company "QA-534 temp", status applied, profile 6adf411b…), download button → VI `"Tải CV | aria=Tải PDF theo profile"`, EN `"Download CV | aria=Download the PDF for this profile"` (aria out of scope); row then deleted via the Xóa confirm → `rows: 0`, still 0 after page reload. Net data change on the QA account: none.
- Header (wide) `["Tải CV","Tải CV"]` (button + account-menu item) on Home / ATS / Applications / Preview; Home main `["Tải CV"]`; ATS main `["Tải CV"]`; Preview main `["In CV"]`; nav item `"Xem trước CV"`. EN: `"Download CV"` everywhere above, Preview `"Print CV"`, nav `"Preview CV"`.

## Acceptance
| Criterion (feature doc AC) | Evidence |
|---|---|
| AC1 tests pass, old asserts updated, new VI/EN typed + select asserts | `Tests  563 passed (563)`; project.model.spec + generalInformation.model.spec updated (see Diff) |
| AC2 build/lint/typecheck | `✓ built in 4.10s`; `lint exit 0`; typecheck `68` ≤ 75, none in changed files |
| AC3 keys in vi + en | i18n grep lines 167-168 / 774-775; changed values edited as vi+en pairs (Diff) |
| AC4 no `required(_mesRequired)` | grep → no output |
| AC5 live required errors name the field, VI + EN | Manual bullets 1-2 |
| AC6 live picker footer Hủy secondary + Lưu primary, X still "Đóng" | Manual bullet 3 + re-check bullet (view modal keeps "Đóng") |
| AC7 live download labels | Manual bullet 4 + REOPEN round 1 bullet (Applications title live VI/EN, narrow account menu opened, Preview "In CV" click → `window.print` called once) |
| AC8 old strings gone | grep → no output |
| Comments per code-comments.md | 1 JSDoc on the exported `requiredMsg` (public function, says why select-like fields differ); 2 one-line WHY comments on the `oneOf([..., ''])` lines; spec-only otherwise |

## Supersedes: none
`grep -n "#534" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Review
`/code-review medium` (background fork) on the working-tree diff, 9 findings:
1. Modal default footer change hit the view modals (Education/Experience/Project) → **fixed** (`closeText` prop, default unchanged; live re-check).
2. careerBreakType '' → oneOf error, field message never shown → **fixed** (`oneOf([..., ''])`; spec assert).
3. project type '' → raw yup English oneOf default → **fixed** (same; spec assert).
4. Applications `aria-label` still "Tải PDF theo profile" → **Noticed, not done** — feature doc `## Out of scope` (operator-confirmed spec).
5. Label passed by hand to ~55 `requiredMsg` calls (suggests `yup.setLocale` + `.label()` in VeeForm) → **declined**: spec Behavior 4 + issue prescribe `withParams` with the model's label key; model specs assert on the model's own error; listed under Noticed.
6. `ats.downloadTemplate` duplicates `header.downloadCv` → **fixed** (key deleted, ATS reuses header key).
7. Lone "Hủy" when the picker has no skills → **fixed** (`common.close` when `skills.length` is 0).
8. Locale tests reset only on success → **fixed** (`afterEach`).
9. Double blank lines where `_mesRequired` was removed → **fixed**.

## Noticed, not done
- `project` / `award` / `certificate` image field label is the hardcoded literal `'Hình ảnh'` (pre-existing i18n gap) → its required error reads "Hình ảnh is required" in EN.
- Key names `preview.exportPdf`, `crud.application.downloadPdfShort`, `ats.downloadTemplate` no longer match their text; values changed, keys kept (smallest diff).
- Applications download `aria-label` "Tải PDF theo profile" — out of scope per feature doc (review finding 4).
- Required label duplicated between `label:` and `requiredMsg(...)` per field — a VeeForm-level `.label()` + `yup.setLocale` would remove it (review finding 5); needs a spec change.
- `.claude/CLAUDE.md` still says "The header VI | EN switch drives i18n.global.locale" — header has no such switch (see operator memory).

## Dead ends
- Changing `Modal.vue`'s default footer text to `common.cancel` — review finding 1: view modals in PageEducation:219 / PageExperience:222 / PageProject:264 also use the default footer → replaced by the `closeText` prop.
- `sed`-free python replace of `    faDownload,\n` asserted count 1 but matched 2 (the indented list line contains it as a substring) → switched to an anchored `sed` per line.

## Seal gate: none (no commit/push; /ship is the operator's step)
