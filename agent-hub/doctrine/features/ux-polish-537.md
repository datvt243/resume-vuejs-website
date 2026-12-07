# UX polish: footer credit, public-link label, form-field attributes, Home KPI time frame and mobile grid

- Status: verified — verified by evidence/verifier/2026-12-07/issue-537-ux-polish-seal.md
- Source: feature request
- Issues: #537
- Anchors: `src/pages/_layouts/Footer.vue`, `src/pages/dashboard/PageInformation.vue`, `src/components/veevalidate/part/FrmInput.vue`, `src/components/veevalidate/part/FrmSelect.vue`, `src/components/veevalidate/part/FrmTextArea.vue`, `src/components/veevalidate/part/FrmPwd.vue`, `src/components/veevalidate/part/FrmCurrency.vue`, `src/components/veevalidate/part/FrmCheckbox.vue`, `src/components/veevalidate/part/FrmCkediter.vue`, `src/components/veevalidate/part/FrmDatePicker.vue`, `src/pages/home/PageHome.vue`
- Last verified: 4a2c054

## Goal
Small fixes from the 2026-11-26 UX audit. The footer stops reading like a
placeholder, the public-link field uses a word users understand, form
config stops showing up as junk DOM attributes, the Home "views" KPI says
which time frame it covers, and the Home KPI row stops filling the first
mobile screen. Related docs: `home-overview.md` (Behavior #3, KPI row),
`personal-information.md` (Behavior #6, public link form).

## Behavior
1. **Footer credit.** The footer line reads `<credit> © <current year>`.
   `<credit>` comes from `footer.copyright` with `{me}` as a link to
   `https://github.com/datvt243` (new tab, as today). Text: VI `Phát triển bởi {me}`, EN `Built by {me}`, `footer.me` =
   `Đạt Võ` in both → "Phát triển bởi Đạt Võ © 2026" / "Built by Đạt Võ © 2026".
2. **Public-link field label.** On `/dashboard/information` → Public link,
   the `slug` field's label comes from a new i18n key (no hardcoded
   `'Slug'` in `PageInformation.vue`). The label and the two slug
   validation messages (`validation.slugFormat`, `validation.slugLength`)
   no longer say "Slug". Label: VI `Đường dẫn của bạn`, EN `Your link`.
   `slugFormat`: VI `Đường dẫn chỉ được chứa chữ thường, số và dấu gạch ngang`,
   EN `Your link may only contain lowercase letters, numbers and hyphens`.
   `slugLength`: VI `Đường dẫn phải từ 3-50 ký tự`, EN `Your link must be 3 to 50 characters`. Validation rules
   (`personal-information.md` #6) don't change.
3. **No model config in the DOM.** Model/field config keys passed to a
   `Frm*` part through `VeeForm` (`v-bind="el"`) never show up as HTML
   attributes on the control or its wrapper. Forbidden attribute names
   (DOM lowercases them): `default`, `col`, `valid`, `convertto`,
   `options`, `showif`, `cellclass`, `checkedvalue`, `monthpicker`.
   Real HTML attributes from the config still reach the control:
   `autocomplete`, `autocapitalize`, `spellcheck`, `inputmode`,
   `placeholder`. Example: on `/dashboard/information`, `#slug` renders as
   `<input … id="slug" autocomplete="off" autocapitalize="none" spellcheck="false">`
   with no `default` or `col` attribute.
4. **Error state on the date picker.** `FrmInput`, `FrmSelect`,
   `FrmTextArea`, `FrmPwd` and `FrmCurrency` already set
   `aria-invalid="true"` and `aria-describedby="<name>-error"` while their
   error shows (since #222) and keep doing so. `FrmDatePicker` now does
   the same for `aria-invalid`: while its field has an error, the picker's
   text input (`#dp-input-<name>`) has `aria-invalid="true"`; without an
   error the attribute is absent (via the picker's `state` prop).
5. **Views KPI time frame.** On Home (`/`), the Views KPI tile (all-time
   visit count, value unchanged) shows a label and hint that say it is
   all-time, so it can't be read as the same number as the "Views in 30
   days" chart next to it. `home.kpiViews`: VI `Tổng lượt xem hồ sơ`, EN
   `Total profile views`. `home.kpiViewsHint`: VI `Từ trước đến nay`, EN `All time`.
6. **Mobile KPI grid.** On Home, the KPI row is two columns below the `sm`
   breakpoint (640px), per DESIGN.md §4.1, and three in one row from
   640px up (as today): `grid-cols-2 sm:grid-cols-3`. The third tile sits
   alone in the left half of row 2 on mobile (no column span).

## Acceptance criteria
- `npx vitest run src/pages/_layouts/Footer.spec.ts` passes with the new
  expected strings `Phát triển bởi Đạt Võ © <year>` (VI) and
  `Built by Đạt Võ © <year>` (EN), and still asserts
  the link `href` is `https://github.com/datvt243`.
- `npx vitest run src/components/veevalidate/VeeForm.spec.ts` passes, with
  a new test that mounts `VeeForm` with fields that carry `default`,
  `col`, `valid`, `convertTo`, `options` (select), `checkedValue`
  (checkbox), `monthPicker` (date), `autocomplete: 'off'`, and asserts
  `wrapper.findAll('[default],[col],[valid],[convertto],[options],[showif],[cellclass],[checkedvalue],[monthpicker]').length === 0`
  and that the text input has `autocomplete="off"`.
- Same spec (or a part spec): a text field with a failing rule, after
  submit, has `aria-invalid="true"` and `aria-describedby="<name>-error"`,
  and an element with id `<name>-error` exists; after the value is fixed,
  neither attribute is present.
- `npx vitest run src/components/veevalidate/part/FrmDatePicker.spec.ts`
  passes, with a test that the picker input has `aria-invalid="true"`
  when the field has an error and no `aria-invalid` when it doesn't.
- `npm run test`, `npm run lint` and `npm run build` pass.
- `src/i18n/index.ts`: every new or changed key exists in both `vi` and
  `en`. `grep -n "label: 'Slug'" src/pages/dashboard/PageInformation.vue`
  returns nothing.
- Live (`npm run dev`, VI): on `/dashboard/information` the public-link
  field label and its two error messages (`Ab` → length, `my--cv` →
  format) show the Behavior #2 text, and `#slug` has no `default`/`col`
  attribute. In EN they show the EN text.
- Live, Home at 375px wide: the first two KPI tiles have the same
  `offsetTop` and the third tile is below them, at the same `offsetLeft` as
  the first. At 1024px wide all three
  have the same `offsetTop`.
- Live, Home: the Views KPI tile shows the Behavior #5 label/hint (VI
  and EN), and its number is unchanged (same as before for the same
  account).

## Edge cases
- The hidden `_id` field (`<FrmInput … type="hidden" class="mb-0">` in
  `VeeForm.vue`): its wrapper still gets `mb-0` (computed `margin-bottom`
  `0px`). No extra gap appears under forms because `class` moved off the
  wrapper.
- `class`/`style` passed by a caller to a `Frm*` part stay on the wrapper
  as today. Only config keys are dropped.
- Date fields with `monthPicker` (Experience/Education/Project start/end)
  still open the month picker and save the same timestamp as before. The
  part reads `monthPicker` itself, it just doesn't render it.
- Localized fields carry `lang`. A `lang="vi"`/`lang="en"` attribute on
  the control is valid HTML and is not required to be removed.
- A field config without `autocomplete` etc. renders no empty attribute
  for it.
- Visit count load failed → Views KPI still shows `—` with the new label.
- Language switch VI ↔ EN updates the footer, the slug label/errors and
  the KPI label live, with no reload.

## Out of scope
- `aria-describedby` on the date picker: `@vuepic/vue-datepicker@9.0.2`
  has no prop for it (only `state` → `aria-invalid`).
- CKEditor (`FrmCkediter`) and checkbox (`FrmCheckbox`) error ARIA:
  the checkbox shows no error text at all, and the editor is a
  contenteditable.
- `FrmArray.vue` and `FrmDate.vue` are not in `VeeForm`'s component map
  (unused), so they are not changed.
- Pointing `aria-describedby` at the hint text (`props.text`).
- Changing the Views KPI to a 30-day number or adding a delta (DESIGN.md
  §4.1 example).
- The Visits page KPIs (`visits.kpiViews`). They already include the range.

## Open questions
All answered — operator 2026-12-07 ("accept all", relayed by coordinator), every proposed default taken:
1. Footer copy → VI `Phát triển bởi {me}`, EN `Built by {me}`, `footer.me` = `Đạt Võ`.
2. Slug label → `Đường dẫn của bạn` / `Your link`, plus both reworded error messages (Behavior #2).
3. Views KPI → keep all-time number, relabel `Tổng lượt xem hồ sơ` / `Total profile views`, hint `Từ trước đến nay` / `All time`.
4. Mobile grid → `grid-cols-2 sm:grid-cols-3`, third tile alone (no span).
5. ARIA → keep existing; add `aria-invalid` to the date picker only; CKEditor + checkbox out of scope.

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-12-07 | Spec drafted; Q1–Q5 open | #537, see `evidence/analyst/2026-12-07/issue-537-ux-polish-spec.md` | - |
| 2026-12-07 | Operator answered Q1–Q5 (accept all defaults); answers folded into Behavior + criteria; stays draft until SEAL | #537, see `evidence/analyst/2026-12-07/issue-537-ux-polish-spec.md` | - |
