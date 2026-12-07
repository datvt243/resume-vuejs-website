# 2026-12-07 - issue-537-ux-polish

- Worker: implementer · Version: 0.1.0 · Node: `issue-537-ux-polish` (haven/diagrams/dev-loop.prime-mermaid.md, IN_PROGRESS)
- Task: `/todo "fix #537"` → #537 "UX polish: footer copy, Slug label, attribute leak, KPI time frame, mobile KPI grid" (https://github.com/datvt243/resume-vuejs-website/issues/537, label `enhancement` → feat)
- Status: sealed_pending_verifier

## Branch
`feature/issue-537-ux-polish-footer` (cut from synced `staging` @ 4a2c054 via `gh issue develop 537 --base staging`) — not main/staging.

## Hub bytes before
103482

## Feature doc
`agent-hub/doctrine/features/ux-polish-537.md` (draft, analyst; Open questions all answered by operator "accept all", 2026-12-07). Analyst note: `evidence/analyst/2026-12-07/issue-537-ux-polish-spec.md`.

## Diff
| file | why |
|---|---|
| `src/components/veevalidate/VeeForm.vue` | hidden `_id` FrmInput `class="mb-0"` → `"!mb-0"` (FrmInput's own `mb-4` is later in the CSS and won → 16px gap; spec edge case wants 0px). `toAttrs()` drops model-only keys (`default`, `col`, `valid`, `showIf`, `convertTo`, `cellClass`) before `v-bind` on each Frm* part and on the hidden `_id` FrmInput (Behavior #3). `getFields` untouched — still used for `el.col` and defaults. |
| `src/components/veevalidate/part/FrmDatePicker.vue` | `monthPicker` is now a declared Boolean prop (`isMonthPicker` computed removed, all reads use `props.monthPicker`) (was read from `useAttrs()`, so it also fell through as a `monthpicker` DOM attribute); `:state="errorMessage ? false : null"` → lib sets `aria-invalid="true"` on `#dp-input-<name>` while in error (Behavior #4; lib `node_modules/@vuepic/vue-datepicker/dist/vue-datepicker.js:4663` `"aria-invalid": d.state === !1 ? !0 : void 0`, `:941` `state: { type: Boolean, default: null }`). |
| `src/i18n/index.ts` | `footer.copyright`/`footer.me` (VI+EN), `validation.slugFormat`/`slugLength` (VI+EN), new `information.slugLabel` (VI+EN), `home.kpiViews`/`kpiViewsHint` (VI+EN) — exact text from spec Behavior #1/#2/#5. |
| `src/pages/dashboard/PageInformation.vue` | `label: 'Slug'` → `label: 'information.slugLabel'`. |
| `src/pages/home/PageHome.vue` | KPI row `grid-cols-1` → `grid-cols-2` (`sm:grid-cols-3` kept) (Behavior #6). |
| `src/pages/_layouts/Footer.spec.ts` | expected strings updated to new copy. |
| `src/components/veevalidate/VeeForm.spec.ts` | +2 tests: no config attrs in DOM / `autocomplete` reaches input / `_id` wrapper keeps `mb-0`; aria-invalid + aria-describedby set on error and cleared after fix. |
| `src/components/veevalidate/part/FrmDatePicker.spec.ts` | +1 test: picker input `aria-invalid` absent → `"true"` on `setFieldError` → absent after clearing. |
| `agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` | node row added (IN_PROGRESS). |

FrmInput/FrmSelect/FrmTextArea/FrmPwd/FrmCurrency already set aria-invalid/aria-describedby (#222) — unchanged.

## Command
From `doctrine/MEMORY.md`, repo root: `npm run test` · `npm run lint` · `npm run build` · `npm run typecheck`. Targeted: `npx vitest run src/components/veevalidate src/pages/_layouts/Footer.spec.ts`.

## Output
**Final run (after review fixes):**
```
      Tests  571 passed (571)
   Start at  09:30:52
   Duration  9.87s (transform 3.67s, setup 0ms, collect 18.73s, tests 5.55s, environment 24.51s, prepare 4.05s)

lint exit 0
✓ built in 4.07s
```
built CSS: `grep -o '\.\\!mb-0{[^}]*}' dist/assets/index-*.css` → `.\!mb-0{margin-bottom:0!important}`. Typecheck: `68` errors; touched-file grep empty.

**First run (before review fixes):**
`npm run test`:
```
 Test Files  72 passed (72)
      Tests  571 passed (571)
   Start at  09:26:05
   Duration  10.31s (transform 3.96s, setup 0ms, collect 19.86s, tests 5.22s, environment 25.73s, prepare 4.35s)
```
(571 = 568 at #535 SEAL + 3 new.)

`npm run lint`:
```
> resume-vuejs-website@1.47.0 lint
> eslint src --ext .js,.ts,.vue

lint exit 0
```
`npm run build` (tail):
```
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 4.21s
```
`npm run typecheck 2>&1 | grep -c "error TS"` → `68` (baseline 75). `npm run typecheck 2>&1 | grep "error TS" | grep -E "VeeForm|FrmDatePicker|PageHome|PageInformation|Footer|i18n/index"` → empty (no errors in touched files).

Targeted run after final edit: `npx vitest run src/components/veevalidate/VeeForm.spec.ts` → `Tests  24 passed (24)`.

Live (`npm run dev` on :5173 started by me and stopped after; debug Chrome :9888, own window; account qa.full@example.com — reads only, slug restored without saving):
- Home 1024px (VI): footer `"Phát triển bởi Đạt Võ © 2026"`; KPI tops `202,202,202` (one row); views tile `"Tổng lượt xem hồ sơ | 5 | Từ trước đến nay"`.
- Home 375px (VI): tiles `{top:242,left:16}`, `{top:242,left:196}`, `{top:370,left:16}` → two columns, third alone at the first tile's left.
- EN (`setUiLang('en')`, no reload): footer `"Built by Đạt Võ © 2026"`; views tile `"Total profile views | 5 | All time"`; 375px tops `194,194,322`, lefts `16,196,16`. Value 5 unchanged.
- `/dashboard/information` VI: label `"Đường dẫn của bạn"`; `#slug` attrs `class,type,id,placeholder,autocomplete,autocapitalize,spellcheck,value` (no `default`/`col`); `Ab` → `"Đường dẫn phải từ 3-50 ký tự"`, `aria-invalid="true"`, `aria-describedby="slug-error"`; `my--cv` → `"Đường dẫn chỉ được chứa chữ thường, số và dấu gạch ngang"`.
- EN: label `"Your link"`; `my--cv` → `"Your link may only contain lowercase letters, numbers and hyphens"`; `Ab` → `"Your link must be 3 to 50 characters"`.
- `document.querySelectorAll('[default],[col],[valid],[convertto],[options],[showif],[cellclass],[checkedvalue],[monthpicker]').length` → `0` on `/dashboard/information` and on the Experience edit modal.
- Experience edit modal (month-picker dates): `#dp-input-startDate` value `"11/2014"`, `#dp-input-endDate` `"07/2020"` (MM/YYYY = month mode still on), `aria-invalid` null without error.

## Acceptance
| Criterion (ux-polish-537.md) | Evidence |
|---|---|
| Footer.spec passes with new VI/EN strings + href | `Footer.spec.ts` updated; part of `Tests 571 passed (571)`; live footer text above |
| VeeForm.spec: no config attrs + `autocomplete="off"` | new test "keeps model config off the DOM…" (fields carry default/col/valid/convertTo/cellClass/options/checkedValue/monthPicker/autocomplete); `24 passed (24)` |
| aria-invalid/aria-describedby on error, cleared after fix | new test "flags an invalid text field…"; live `#slug` `aria-invalid="true"`, `aria-describedby="slug-error"` |
| FrmDatePicker.spec aria-invalid test | new test "sets aria-invalid on the picker input only while the field has an error"; in 571 pass |
| test, lint, build pass | outputs above |
| i18n keys in vi+en; no `label: 'Slug'` | Diff row i18n (each key edited in both blocks); `grep -n "label: 'Slug'" src/pages/dashboard/PageInformation.vue` → empty (replaced by `information.slugLabel`) |
| Live slug label/errors VI+EN, no default/col on `#slug` | Live bullets above |
| Live 375px / 1024px grid offsets | Live bullets above |
| Live Views KPI label/hint VI+EN, number unchanged | `5` in both, label/hint above |
| Edge: `_id` wrapper margin 0px | `class="!mb-0"` → built rule `.\!mb-0{margin-bottom:0!important}` beats `.mb-4{margin-bottom:1rem}` (byte offsets in `index-*.css`: `.mb-0{` 42225 < `.mb-4{` 42327 before, so plain mb-0 lost); VeeForm test asserts `form > .\!mb-0 input[type="hidden"]` |
| Edge: monthPicker dates still month mode | live MM/YYYY values; `format()` uses `props.monthPicker` |
| Comments per code-comments.md | one new `//` WHY line in VeeForm.vue (`toAttrs`) and one in the spec (why `!mb-0`); no issue refs, no history |

## Supersedes: none
`grep -n "537" agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Review
`/code-review medium` (forked skill run, 8 findings) + inline caller check (`grep -rn "FrmDatePicker\|monthPicker\|month-picker" src` → only VeeForm map, barrel, models setting `monthPicker: true` at `types/model.type.ts:154,164`):
1. PageHome third KPI tile alone at half width on mobile → **by spec** (operator Q4: "third tile alone, no span").
2. FrmDatePicker no `aria-describedby` → **by spec** (Out of scope: lib 9.0.2 has no prop for it).
3. `type`/`placeholder` still fall through to FrmDatePicker/FrmCheckbox wrapper `<div>` → **by spec** (not in Behavior #3 forbidden list) → moved to Noticed.
4. `inheritAttrs` on → attrs on wrapper and control; hidden `_id` `mb-0` loses to `mb-4` → **fixed** the gap (`!mb-0`, verified in built CSS); the double-binding of real HTML attrs → Noticed.
5. `valid`/`showIf` stripped in both `getFields` and `toAttrs` → cleanup, **not changed**: `getFieldId` reads raw `props.fields`, so `toAttrs` must strip them too; noted.
6. `isMonthPicker` alias of `props.monthPicker` → **fixed** (computed removed).
7. 50ms `setTimeout` in aria test → **false positive**: same wait the spec's existing `submit` helper uses (`VeeForm.spec.ts:92`); validation debounce is fixed, not load-dependent.
8. `monthPicker` presence → value semantics → **false positive**: every setter passes `true` (grep above).
- Earlier inline find: `:state` must be `null` not `undefined`-cast-to-false → fixed during implementation.

## Noticed, not done
- `getFields` / `toAttrs` both strip `valid`/`showIf`; could unify by deriving `getFieldId` from `getFields` (review #5).
- Real HTML attrs from config (`autocomplete`, `autocapitalize`, `spellcheck`, `type` on date wrapper) still also fall through onto the Frm* wrapper `<div>` (no `inheritAttrs: false` in the parts). Not in the spec's forbidden list; fixing needs `inheritAttrs:false` + moving `class` to the wrapper in 5 parts.
- `.claude/CLAUDE.md` still says "The header VI | EN switch" (memory: no such header button).

## Dead ends
- VeeForm aria test: `setValue('Ann')` + `flushPromises()` (and + `trigger('blur')`) left `aria-invalid "true"` (`AssertionError: expected 'true' to be undefined`) — vee-validate re-validates on a timer; switched to the same `setTimeout(50)` wait the spec's `submit` helper already uses.
- Hidden `_id` check via `parentElement` failed (`expected false to be true`) — input sits in an inner div; switched to `form > .mb-0 input[type="hidden"]`.

## Seal gate
none — no outward-facing action (no commit/push).
