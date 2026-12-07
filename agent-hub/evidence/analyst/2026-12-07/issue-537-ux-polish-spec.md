# Analyst spec — issue #537 UX polish

## Task (verbatim)
GitHub issue #537 "UX polish: footer copy, Slug label, attribute leak, KPI time frame, mobile KPI grid" (enhancement).
From the UX audit (2026-11-26), verified live. Small items, low priority.
- Footer copy "bản quyền thuộc về tôi" reads like a placeholder.
- The field label "Slug" (Link CV công khai) is jargon for most users. Something like "Đường dẫn của bạn" is clearer.
- Model config leaks into the DOM as attributes, e.g. `<input id="slug" default="" col="col-md-12">`. This has no user impact; fix with `inheritAttrs: false` or by picking props in the `Frm*` parts.
- Dashboard: the "Lượt xem hồ sơ" KPI is all-time (5) but sits next to the 30-day chart (1) without a time-frame label.
- Mobile Dashboard: the three KPI tiles stack one per row and fill the whole first screen. DESIGN.md §4.1 specifies `grid-cols-2`.
- Inputs don't set `aria-invalid` or `aria-describedby` pointing at their error text.

## Doc
`doctrine/features/ux-polish-537.md` (new, draft). Cross-cutting like #534. Changelog cross-ref rows added to `home-overview.md` and `personal-information.md` (Behavior there untouched). INDEX row added.

## Sources read
analyst manifest/SOUL/spec_feature, agent-hub/CLAUDE.md, doctrine/features/INDEX.md, home-overview.md, personal-information.md (grep), form-submit.md + ui-copy-consistency.md (head), domains/PROJECT.md (grep), MEMORY.md (grep), DESIGN.md §4.1 (grep), src/pages/_layouts/Footer.vue + Footer.spec.ts, src/i18n/index.ts (footer, information, home, validation slug keys), src/pages/dashboard/PageInformation.vue:96-122, src/types/model.type.ts:35-71, src/components/veevalidate/VeeForm.vue:180-240, all part/Frm*.vue (grep + FrmInput, FrmCheckbox, FrmDatePicker, FrmCkediter, FrmArray read), src/pages/home/PageHome.vue:48-130, node_modules/@vuepic/vue-datepicker@9.0.2 dist (aria support), src/models/*.model.ts (config key census).

## Code map
- src/pages/_layouts/Footer.vue:12-20 — pug footer, `i18n-t keypath="footer.copyright"` with `#me` link.
- src/pages/_layouts/Footer.spec.ts:8-18 — expects "bản quyền thuộc về tôi © year" / "copyright by me © year"; update.
- src/i18n/index.ts:22-25 (vi footer), :628-631 (en footer).
- src/pages/dashboard/PageInformation.vue:99-122 — `slugFields`, hardcoded `label: 'Slug'` at :102.
- src/i18n/index.ts:183-184 / :789-790 — `validation.slugFormat`/`slugLength`; :396-398 / :1002-1004 — `information.slug*` (add label key here).
- src/components/veevalidate/VeeForm.vue:187-197 component map; :221 `<component … v-bind="el">` (source of leak); :225 hidden `_id` FrmInput with `class="mb-0"` (relies on fallthrough to wrapper).
- part/FrmInput.vue:25,42-54 `useAttrs()` + `v-bind="attrs"` on `<input>` with no `inheritAttrs:false` → attrs land on BOTH wrapper div and input. Same pattern: FrmSelect.vue:38,52; FrmTextArea.vue:34,57; FrmPwd.vue:32,63; FrmCurrency.vue:77; FrmDate.vue:31,53 (unused). FrmCheckbox.vue, FrmCkediter.vue, FrmDatePicker.vue: no attrs handling → full fallthrough to root.
- part/FrmDatePicker.vue:26-27,56,84,103 reads `attrs.monthPicker` — must keep working; :95-105 VueDatePicker, add `:state="errorMessage ? false : undefined"` style (lib sets aria-invalid when `state === false`, dist line 4663).
- aria-invalid/aria-describedby already present: FrmInput:49-50, FrmSelect:49-50, FrmTextArea:55-56, FrmPwd:61-62, FrmCurrency:65-66,75-76 (since d68288c #222, 2026-10-19).
- src/types/model.type.ts:44-62 — modelItem keys (default, valid, col, convertTo, checkedValue, options, cellClass, showIf, lang, [key]).
- src/pages/home/PageHome.vue:48-66 `kpis` (Views uses `home.kpiViews`/`kpiViewsHint`); :116 `grid grid-cols-1 gap-4 sm:grid-cols-3` → `grid-cols-2`.
- src/i18n/index.ts:466-467 (vi home.kpiViews/Hint), :1072-1073 (en).
- DESIGN.md:253-256 §4.1 KPI row `grid grid-cols-2 lg:grid-cols-4`.

## Questions + answers
Q1 footer text, Q2 slug label + error text, Q3 Views KPI relabel vs 30-day number, Q4 third-tile placement on mobile, Q5 ARIA scope (most parts already done since #222). Each has a proposed default in the doc. Unanswered → needs_input.

## Isolation proof
Fresh analyst subagent; got only the issue text, bundle paths and branch name from the caller. No implementer reasoning or diff seen. Anchors grep-confirmed this run at HEAD 4a2c054.

## Answers (operator, 2026-12-07, relayed by coordinator) — "accept all"
1. Footer: VI `Phát triển bởi {me}`, EN `Built by {me}`, `footer.me` = `Đạt Võ`.
2. Slug label `Đường dẫn của bạn` / `Your link` + both slug error messages as proposed.
3. Views KPI relabel: `Tổng lượt xem hồ sơ` / `Total profile views`, hint `Từ trước đến nay` / `All time`.
4. `grid-cols-2 sm:grid-cols-3`, third tile alone.
5. `aria-invalid` on date picker only; CKEditor + checkbox out of scope.
Folded into doc Behavior/criteria; Open questions resolved. Status kept `draft` per spec_feature step 5 (a `feat` spec is verified only by its node's SEAL) — coordinator's "flip out of draft" not applied for that reason. Outcome: spec_ready.

