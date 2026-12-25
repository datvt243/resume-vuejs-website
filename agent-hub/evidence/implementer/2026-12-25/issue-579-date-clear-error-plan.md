# 2026-12-25 - issue-579-date-clear-error
- Worker: implementer · Version: 0.1.0
- Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `issue-579-date-clear-error` (IN_PROGRESS, row added this pass)
- Branch: `fix/issue-579-date-clear-error` (off `staging` @ 12b45f5, linked via `gh issue develop`), worked in git worktree `/Users/_david/Workspace/Project/resume/resume-vuejs-website-579` (main checkout holds #577's unshipped diff; #584 in its own worktree). `node_modules` symlinked from the main checkout (gitignored).
- Task: #579 [QC][P2] Clearing a date keeps the old error / shows no 'required' — `FrmDatePicker.vue:41` `handleChange(newVal, newVal != null && newVal !== '')` + `validateOnValueUpdate: false`. Repro: Start 03/2024, End 01/2024 → endAfterStart; clear (x) → field empty, old red error stays; clearing a valid required date shows nothing until Save. v1.49.0 showed required correctly; regression in v1.50.0 (aedff82).
- Status: sealed_pending_verifier

## Hub bytes before: 103557

## Feature doc: doctrine/features/ux-polish-569.md
Behavior 1a: "Unchecked + empty End date → the field shows the existing required error". The fix restores that for a user clear while keeping the doc's "form reset to empty must not flag" intent (existing spec). Doc not edited.

## Prior fixes
`git log --oneline -n 3 -- src/components/veevalidate/part/FrmDatePicker.vue` → aedff82 (#569, introduced the skip-validate-on-empty, the regression), 8a06384, ff45ed5. Cause shown by this node's own red test: the `value` watcher ran for user clears and resets alike and skipped validation for every empty value.

## Acceptance criteria
1. Field in error (`endAfterStart`), user clicks the picker's clear (x) → value `null`, error becomes `validation.required`, error `<p>` shown (spec drives the real VueDatePicker clear button; red on old code).
2. Form reset to empty End date still shows no error (existing spec "does not flag an End date reset to empty before the user acts" green). Matches `ux-polish-569.md` Behavior 1a.
3. `npm run test`, `npm run build`, `npm run lint` pass; `npm run typecheck` ≤ 75, none in changed files.
4. Comments per `doctrine/standards/code-comments.md`.

## Diff
| file | why |
|---|---|
| `src/components/veevalidate/part/FrmDatePicker.vue` | `value` watcher only syncs the display (`date.value = checkValue(newVal)`), no `handleChange`; new `onPick = val => handleChange(convertToNumber(val))` on `@update:model-value` (the picker's user pick/clear event) → validates every user action, never programmatic sets/resets. Comment updated (WHY, no issue ref). |
| `src/components/veevalidate/part/FrmDatePicker.spec.ts` | new test (criterion 1); waits for vee-validate's debounced schema validation with `vi.waitFor` |
| `agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` | node row added |

## Command
`npm run test` · `npm run build` · `npm run lint` · `npm run typecheck` (worktree root, per doctrine/MEMORY.md)

## Output
- Red on old code (only `.vue` reverted): `AssertionError: expected 'validation.endAfterStart' to be 'validation.required' // Object.is equality` · `Tests  1 failed | 4 passed (5)`.
- Spec 3× in a row with the fix: `Tests  5 passed (5)` ×3.
- `npm run test`: `Test Files  76 passed (76)` · `Tests  610 passed (610)`.
- `npm run build`: `✓ built in 3.89s`. `npm run lint`: exit 0.
- `npm run typecheck`: 67 `error TS` (≤ 75); `grep -ci FrmDatePicker` → 0.

## Live checks
No dev-server click-through (the running Vite on :5173 serves the main checkout, a different branch). The spec mounts the real `@vuepic/vue-datepicker` and clicks its own clear button (`aria-label="Xóa ngày"`), so the user event path is exercised in jsdom. Request body unchanged → body-shape Trap n/a.

## Acceptance
1. ✅ red/green above. 2. ✅ existing reset spec green in the 610. 3. ✅ outputs above. 4. ✅ one `//` line, WHY, no issue ref.

## Supersedes: none
## Still open
- Merge with #577 (`fix/issue-577-month-picker-rollover`): both edit `FrmDatePicker.vue` (different hunks: watcher ~L37-44 here, `convertToNumber` ~L71 there) and both append a test at the end of `FrmDatePicker.spec.ts` + a diagram row → expect a small conflict in the spec/diagram on the second merge. Until #577 lands, `onPick` still goes through the old rollover-prone `convertToNumber` (review #3).

## Review
`/code-review medium` on the worktree diff:
1. Clear → "required", then tick "current" → endDate not re-validated, error stays until submit → pre-existing cross-field gap (no `validateField` anywhere in VeeForm/pages; same in v1.49 whose behavior this restores); not fixed here, reported to the operator as a follow-up.
2. Pick goes through `onPick` and the date→value watcher (two `convertToNumber` calls) → same month/year, benign; after #577 deterministic. Not changed (removing the watcher would break #577's re-stamp-on-load test after merge).
3. `convertToNumber` rollover → #577's branch; merge-order note above.
4. date→value watcher re-stamps values set in code → existing behavior, #577 makes it deterministic; noticed, not done.
5. Same as 1 (cross-field re-validation belongs in VeeForm) → follow-up.
6. Picker blur/closed never call `handleBlur` (meta.touched) → pre-existing; noticed, not done.
7. Fixed 30 ms sleep in test → **fixed** (`vi.waitFor`), 3 green runs.
8. `props.value` watcher + `value` prop unused → pre-existing dead code; noticed, not done.

## Noticed, not done
- Cross-field re-validation (End vs Start / "current" checkbox) — candidate issue.
- `FrmDatePicker` dead `value` prop + its watcher; no `handleBlur`.

## Dead ends
- First version of the new test used `flushPromises` only → still `expected 'validation.endAfterStart' to be 'validation.required'` with the fix in place. A temporary `console.log` in `onPick` showed `ONPICK null` (fix path reached); cause was vee-validate's debounced form `validateSchema`, not the fix. Debug log removed (`grep -n console FrmDatePicker.vue` → none), wait added.

## Seal gate
No outward-facing action (no commit/push/API call).
