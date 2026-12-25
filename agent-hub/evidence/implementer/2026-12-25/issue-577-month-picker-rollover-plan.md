# 2026-12-25 - issue-577-month-picker-rollover
- Worker: implementer · Version: 0.1.0
- Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `issue-577-month-picker-rollover` (IN_PROGRESS, row added this pass)
- Branch: `fix/issue-577-month-picker-rollover` (off `staging` @ 12b45f5, linked via `gh issue develop`)
- Task: #577 [QC][P1] Month picker saves the wrong month on days 29–31 — `FrmDatePicker.convertToNumber` builds the date from `new Date()` + `setMonth` + `setFullYear`; today Jan 31 + Feb 2022 → 03/2022; the watcher loop re-stamps loaded values, so opening an edit form on those days shifts stored dates.
- Status: sealed_pending_verifier

## Hub bytes before: 103557

## Feature doc: doctrine/features/ux-polish-537.md
Covers `src/components/veevalidate/part/Frm*.vue` (date picker aria-invalid). Its Behavior has no rule about which day/time a month pick is stored at, so this fix contradicts nothing. Doc not edited.

## Prior fixes
`git log --oneline -n 5 -- src/components/veevalidate/part/FrmDatePicker.vue` → aedff82 (#569: empty value stays empty, `validateOnValueUpdate: false`), 8a06384 (#537 aria-invalid), ff45ed5 (#356 locale), d313dca, d68288c. None touched the `setMonth`/`setFullYear` lines' logic; the bug is pre-existing (issue says so).

## Acceptance criteria
1. Month pick result does not depend on today's date: with "today" faked to 2026-01-31, a loaded Feb 2022 value shows `02/2022` and is stored as Feb 2022 (spec, red on old code, green on new).
2. Stored value reads as the same month in UTC as well (backend PDF/DOCX format with server-local `getMonth()`; Render = UTC) — spec asserts `getUTCMonth()`, run under 4 TZs.
3. `npm run test`, `npm run build`, `npm run lint` pass; `npm run typecheck` ≤ baseline 75, none in changed files.
4. Comments per `doctrine/standards/code-comments.md`.

## Acceptance criteria clarified: issue's "build with new Date(year, month, 1)" → `new Date(year, month, 15)`
Why: local midnight on the 1st in UTC+7 = previous day 17:00Z; the API renders the month with server-local `getMonth()` (`resume-nodejs-api/src/services/createPDF.ts:131-133`, `createPDF.ats.ts:64-66`, `createDocx.ts:38`). Check: `TZ=UTC node -e 'new Date(Date.UTC(2022,0,31,17)).getMonth()+1'` → `1` (Feb 1 +07 renders as 01/2022). Mid-month stays in the same month for any offset ±14h. Same point raised independently by /code-review finding 1 (it suggested noon on the 1st, which covers only ±12h).

## Diff
| file | why |
|---|---|
| `src/components/veevalidate/part/FrmDatePicker.vue` | `convertToNumber` monthPicker branch: `new Date()`+`setMonth`+`setFullYear` → `+new Date(value.year, value.month, 15)`, one `//` WHY comment |
| `src/components/veevalidate/part/FrmDatePicker.spec.ts` | new test: fake Date 2026-01-31, `setFieldValue('startDate', Feb 3 2022 09:00)` after mount → input `02/2022`, value `+new Date(2022, 1, 15)`, `getUTCMonth()` = 1 |
| `agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` | node row added (IN_PROGRESS) |

## Command
`npm run test` · `npm run build` · `npm run lint` · `npm run typecheck` (repo root, per doctrine/MEMORY.md)

## Output
- Red on old code (only `.vue` reverted, new spec kept): `AssertionError: expected '03/2022' to be '02/2022' // Object.is equality` · `Tests  1 failed | 4 passed (5)` — reproduces the issue exactly.
- `npm run test`: `Test Files  76 passed (76)` · `Tests  610 passed (610)` (run twice, both green).
- TZ sweep of the spec: `Asia/Ho_Chi_Minh: Tests 5 passed (5)` · `UTC: Tests 5 passed (5)` · `America/Los_Angeles: Tests 5 passed (5)` · `Pacific/Kiritimati: Tests 5 passed (5)`.
- `npm run build`: `✓ built in 4.04s` (after the final comment edit; chunk-size warning only, pre-existing).
- `npm run lint`: exit 0.
- `npm run typecheck`: 67 `error TS` lines (≤ baseline 75); `grep -ci FrmDatePicker` → 0.

## Live checks
Operator's own Vite on :5173 (not started by me, left running): `GET /resume-vuejs-website/src/components/veevalidate/part/FrmDatePicker.vue` → `200`, transformed source contains `value.month, 15`. No click-through; the picker behavior is covered by the jsdom spec above. Request body shape unchanged (still epoch ms number), so the PROJECT.md body-shape Trap's live API call does not apply.

## Acceptance
1. ✅ red/green output above. 2. ✅ UTC assert + TZ sweep. 3. ✅ test/build/lint/typecheck above. 4. ✅ one `//` WHY line, no issue ref (removed `(#577)` per the standard).

## Supersedes: none
(grep `577` in the active diagram → only this row.)

## Review
`/code-review medium` on the diff (pre-TZ-change version, `day 1`):
1. Local midnight on the 1st shows the previous month in UTC → **fixed** (day 15, see clarified criteria).
2. Same-month re-pick doesn't re-stamp (date watcher JSON check), so Start can keep an old raw day and a same-month End fails `endAfterStart` → **still open → #584** (validator compares raw timestamps; next node in this /todo run).
3. `model.type.ts:150` end-after-start compares raw ms → **#584** (same).
4. Records already saved with a rolled-over month aren't repaired → no way to tell a rolled-over value from a real one; noticed, not done.
5. Same-month entries now tie on sort → the old tie-break was today's save-time day, not meaningful order; noticed, not done.
6. Test couldn't catch TZ → **fixed** (`getUTCMonth` assert + 4-TZ run).
7. Duplicates `fromIsoDate`'s month logic (`jsonResume.ts:26`, local midnight day 1 → same UTC issue on JSON Resume import) → noticed, not done.

## Still open
- #584 (same-month Start/End compare by pick order) — separate issue, next in this run.

## Noticed, not done
- `src/utilities/jsonResume.ts` `fromIsoDate` stores `YYYY-MM` imports at local midnight on day 1 → same UTC-month shift on PDF export for imported entries.
- Existing rolled-over records (saved on day 29–31) stay wrong; user must re-pick.

## Dead ends
- First spec used `initialValues` + no post-mount set: passed alone, failed in the full suite (`expected 1644858000000 to be 1643648400000` — init path did not re-stamp). Switched to `setFieldValue` after mount (the edit-form load path); deterministic since.

## Seal gate
No outward-facing action (no commit/push/API call).
