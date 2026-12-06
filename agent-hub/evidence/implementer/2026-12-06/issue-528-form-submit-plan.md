# 2026-12-06 - issue-528-form-submit

- Worker: implementer · Version: 0.1.0
- Node: `issue-528-form-submit` on `haven/diagrams/dev-loop.prime-mermaid.md` (new row, IN_PROGRESS → sealed_pending_verifier)
- Branch: `feature/issue-528-forms-enter-doesn-t` (off `staging` @ `332900f`, linked to #528 via `gh issue develop`)
- Task (verbatim): GitHub issue #528 "Forms: Enter doesn't submit login; disabled Save gives no reason" — Fix: use a real `<form @submit.prevent>` with `type="submit"`. Keep the button enabled. On submit, validate, focus the first invalid field and show its error. Acceptance: Enter submits login. Clicking Save on an invalid form focuses the first error instead of doing nothing.
- Pre-step: operator chose "Stash, then proceed" for 2 uncommitted kit-sync files on `staging` (`agent-hub/.kit-version`, `agent-hub/.sys-ignore`) → `git stash push -u -m "agent-hub kit sync f1b0226 …"`; stash left for the operator.

## Hub bytes before: 103198

## Feature doc: doctrine/features/form-submit.md
Draft by analyst (`evidence/analyst/2026-12-06/form-submit-spec.md`), no blocking open question (2 defaults taken from the issue wording: Enter for every VeeForm; VI|EN auto-switch). `auth-login.md` Behavior #3 updated by the analyst. No contradiction with the doc.

## Diff
| File | Why |
|---|---|
| `src/components/veevalidate/VeeForm.vue` | `<form ref="formEl" novalidate @submit.prevent="onSubmit">`; submit button `type="submit"`, `:disabled="submitting"` only (was `!meta.valid \|\| submitting`), `@click` removed (B1, B3). `onSubmit`: non-reactive `inFlight` guard (B7), `await validate()` (validates every field incl. pristine, B4, B5) → invalid: `focusFirstError()` and return; valid: `submitFn(values)` + `resetAfterSave` as before, `submitting` (spinner) only set once the request starts (B3). `focusFirstError`: first invalid, non-`showIf`-hidden field, preferring the language on screen; switches `formLang` only when every error is in the hidden one (B6), `nextTick`, focuses the first `input/select/textarea/[contenteditable]` inside the field wrapper (new `data-field` attr). `meta` no longer destructured (unused). `novalidate`: browser's own `type=email`/`required` bubbles must not pre-empt the yup errors. |
| `src/components/veevalidate/VeeForm.spec.ts` | Rewrote the 5 tests that pinned the old disabled/pristine-submits quirk; added: type=submit + enabled pristine & after clear (AC1a), valid submit once (AC1b), pristine invalid → no call + error + focus (AC1c), two invalid → first focused (AC1d), hidden-EN-only error → switch to EN + focus (AC1e), shown-language error wins (review fix), second submit while pending ignored (AC1f). Existing click-based submits → `form.trigger('submit')`. `mountAttached` (attachTo is broken on this test-utils + Vue 3.4 pair, same workaround as Modal.spec) + `afterEach` cleanup. |
| `doctrine/features/form-submit.md`, `INDEX.md`, `auth-login.md` | Analyst's pass-0 doc work. |
| `haven/diagrams/dev-loop.prime-mermaid.md` | Node row appended. |

`PageLogin.vue` unchanged (B9 — it gets the behavior through VeeForm).

## Command
`npm run test` · `npm run lint` · `npm run typecheck` · `npm run build` (repo root, from `doctrine/MEMORY.md`)

## Output (final run, after review fixes)
- test: ` Test Files  70 passed (70)` / `      Tests  549 passed (549)`; `npx vitest run src/components/veevalidate/VeeForm.spec.ts` → `Tests  22 passed (22)`
- lint: `lint exit 0`
- typecheck: `68` errors total (`grep -c "error TS"`), baseline 75 → ≤ baseline; `grep -c VeeForm` → `0` (an intermediate TS2339 in the spec, `.focus()` on `VueNode<Element>`, was fixed with an `HTMLInputElement` cast).
- build: `✓ built in 3.93s`
- AC7: `grep -n 'disabled="!meta.valid' src/components/veevalidate/VeeForm.vue` → no output.

## Manual (npm run dev :5173, Claude-started; debug Chrome :9888, Claude-launched; Playwright; `qa.full@example.com` only)
- `#/login`, both fields emptied, button before click `{"type":"submit","disabled":false}`; click → `requests: []`, `active: "email"`, errors `["Email là bắt buộc","Mật khẩu là bắt buộc"]` (AC4).
- `#/login`, QA email + password filled, focus password, `Enter` → `["POST /api/v1/auth/login"]` (one), URL `#/dashboard/information` (AC3).
- `#/dashboard/education` → "Thêm": Save `{"type":"submit","disabled":false}` before click; click on empty form → `reqs: []`, `active: "school"`, errors `["Vui lòng nhập","Vui lòng nhập"]` (AC5). After the `inFlight` change: a MutationObserver on Save recorded `busyFlips: []` (no disabled/spinner flicker on an invalid submit).
- Same modal, School + Major filled, `Enter` in Major (single-line) → exactly one `POST /api/v1/education/create`, modal closed (AC6 first half). (Run was meant to press Enter in the description, but `description` is a CKEditor field — the locator hit CKEditor's hidden `<textarea>`, focus stayed on `#major`; logged under Dead ends.) The record `QA Enter-submit test 528` was deleted after: `DELETE /api/v1/education/delete/6b14c76eb0f09eb90691cf6f`, `remaining: 0`.
- Same modal, click in CKEditor `.ck-editor__editable` (`activeIsEditor: true`), type `line1` Enter `line2` → `reqs: []`, html `<p …>line1</p><p>line2</p>` (AC6 second half, B2).
- Date picker: click `#dp-input-startDate` → menu open (`1`), `Enter` → `reqs: []`, modal still open (edge case "date picker open + Enter").
- Final code (after review fixes): School emptied, `Enter` in Major → `active: "school"`, errors `["Vui lòng nhập","Vui lòng nhập"]` (the request list of that run was lost to a strict-mode locator error after the check; invalid path, nothing to save).
- Not live-checked: a plain `<textarea>` field (no model on the tested pages uses `type: 'textarea'` visibly here; browser never submits on Enter in a textarea by spec); CKEditor as first *invalid* field (no required CKEditor field on Education).

## Acceptance
| Criterion (form-submit.md) | Evidence |
|---|---|
| AC1 a–f VeeForm.spec tests | `22 passed`; tests named per row in Diff |
| AC2 test/lint/build exit 0 | `549 passed`; `lint exit 0`; `✓ built in 3.93s` |
| AC3 Enter on login submits once, lands on dashboard | Manual login Enter |
| AC4 empty login click → no request, errors, email focused | Manual |
| AC5 Education empty Save → no request, errors, focus first required, Save never disabled | Manual |
| AC6 Enter in single-line saves once; Enter in CKEditor = newline, no save | Manual |
| AC7 no `disabled="!meta.valid` | grep empty |
| Typecheck ≤ baseline, none in changed files | 68 ≤ 75, 0 VeeForm hits |
| Review findings handled | `## Review` |
| comments per code-comments.md | 3 new comments, WHY-only, no issue refs (Save-stays-enabled, `inFlight` vs `submitting`, language-on-screen wins) |

## Supersedes: none
`grep -n "#528" haven/diagrams/*.md` → 0 before this row.

## Review
`/code-review medium` (forked, uncommitted diff) → 9 findings:
1. Only failing field hidden by `showIf` → submit blocked, nothing shown → known limit already recorded in the doc's Edge cases (today's models make conditional fields optional via `.when`) → not fixed, Noticed.
2. First error picked in raw field order: a hidden-language error earlier in the list beats a visible one → **fixed** (`invalid.find(shown language) || invalid[0]`) + test.
3. `submitting` set before validation → spinner/disabled flicker on invalid submit → **fixed** before the review landed (`inFlight`), measured `busyFlips: []`.
4. `submitFn` gets the live `values`, `resetAfterSave` mutates it → pre-existing, behavior unchanged by this diff → Noticed.
5. Could use vee-validate `handleSubmit` + `isSubmitting` → would change what `submitFn` receives (cloned snapshot) for every page → out of SmallestDiff scope → Noticed.
6. CKEditor focus via native `.focus()` on the editable → CKEditor's FocusObserver listens to DOM focus on the editable; not live-checked (no required CKEditor field) → Noticed.
7. `return focusFirstError()` not awaited inside the guard → **fixed** (`await focusFirstError(); return`).
8. Spec leaks attached forms on a failing assertion → **fixed** (`afterEach` cleanup).
9. Fixed 50ms wait in the spec's `submit` helper → kept: `validate()` settles on a real timer and there's no single DOM condition to `waitFor` that fits every caller; 22 tests run in well under 1s → Noticed.

## Noticed, not done
- Review 1: an invalid field hidden by `showIf` silently blocks Save (no visible error). Fallback (e.g. toast) would need a product decision.
- Review 4/5: `submitFn(values)` passes the live reactive object; a `handleSubmit`-based rewrite would hand pages a snapshot.
- Review 6: CKEditor-first-invalid focus not verified live.
- Review 9: spec `submit` helper uses a fixed 50ms wait.
- Memory note `live-check-dev-origin` says Enter didn't submit login in Playwright — that was this bug; true no more after this diff.

## Dead ends
- First modal run: `page.focus('.modal textarea#description')` timed out — `description` is a CKEditor field (`defaultDescription`), the only `<textarea>` there is CKEditor's hidden source element with no id.
- Second run: locator `[data-field="description"] textarea` resolved to that hidden textarea; `focus()` left focus on `#major`, so `Enter` submitted the (valid) form — looked like "Enter in textarea saves" but `active` was `major`. Re-ran on `.ck-editor__editable` → no save.
- `attachTo: document.body` in the spec → `TypeError: app.onUnmount is not a function` (test-utils 2.4.11 + Vue 3.4.31) → manual append, as Modal.spec does.
