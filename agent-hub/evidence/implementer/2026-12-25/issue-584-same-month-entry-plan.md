# 2026-12-25 - issue-584-same-month-entry
- Worker: implementer · Version: 0.1.0
- Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `issue-584-same-month-entry` (IN_PROGRESS, row added this pass)
- Branch: `fix/issue-584-same-month-entry` (off `staging` @ 12b45f5, linked via `gh issue develop`), worked in git worktree `/Users/_david/Workspace/Project/resume/resume-vuejs-website-584` (main checkout holds #577's unshipped diff on its own branch; worktree keeps the two issues apart without commit/stash). `node_modules` symlinked from the main checkout (gitignored, `git status` clean of it).
- Task: #584 [QC][P3] One-month entry passes or fails depending on pick order — `src/types/model.type.ts:150` endDate `min(ref('startDate'))` compares raw ms; both values carry pick-time ms. Fix: normalize, then decide if same-month is allowed (align with the API's `greater` rule).
- Status: sealed_pending_verifier

## Hub bytes before: 103812

## Operator decision (asked via AskUserQuestion, 2026-12-25)
Q: should a one-month entry (Start month = End month) be valid? A: **"Disallow (Recommended)"** — compare by month in the frontend validator, End month must be later than Start month regardless of pick order; matches API `endDate = Joi.number().greater(Joi.ref('startDate'))` (`resume-nodejs-api/src/config/joi.config.ts:76`).

## Feature doc: doctrine/features/ux-polish-569.md
Behavior 1a said "End date before Start date → `validation.endAfterStart`". The operator's answer extends it to the same month.
## Feature doc changed
Behavior 1a now: before Start or same month → `validation.endAfterStart`, by calendar month; Changelog row 2026-12-25 added (node `issue-584-same-month-entry`). Changed only after the operator's explicit answer above.

## Prior fixes
`git log --oneline -n 4 -- src/types/model.type.ts` → aedff82 (#569: endDateValid, empty End + "current" rule), 46016d1, c338fc4, b7b035c. #569 introduced `endDateValid` with `min(ref)`; this node replaces only that `then` branch. Related: #577 (`evidence/verifier/2026-12-25/issue-577-month-picker-rollover-seal.md`, branch `fix/issue-577-month-picker-rollover`, not yet merged) — picker now stamps the 15th.

## Acceptance criteria
1. Same-month Start/End → `validation.endAfterStart` in both pick orders (End ms later or earlier than Start ms), all 4 models (experience, education, project, certificate).
2. Next month passes even when its stamp is an earlier day of the month; earlier month → `endAfterStart`.
3. Existing #569 rules unchanged (empty + current, missing Start date).
4. `npm run test`, `npm run build`, `npm run lint` pass; `npm run typecheck` ≤ 75, none in changed files.
5. Comments per `doctrine/standards/code-comments.md`.

## Diff
| file | why |
|---|---|
| `src/types/model.type.ts` | `monthIndex(ms)` (local year*12+month) + `endDateValid`'s `then`: `s.min(yup.ref('startDate'))` → `s.test('endAfterStart', 'validation.endAfterStart', end == null \|\| monthIndex(end) > monthIndex(this.parent.startDate))`; one `//` WHY line |
| `src/models/endDate.model.spec.ts` | "after Start" test: earlier value → Dec 2021 (clearly earlier month, review #4), pass value → Feb 2022; new test: same-month both orders reject, next month with earlier day passes |
| `src/models/experience.model.spec.ts` | fixture `startDate: 1, endDate: 2` (same month, now correctly invalid) → Jan 1 / Feb 1 2024 |
| `agent-hub/doctrine/features/ux-polish-569.md` | Behavior 1a + Changelog (see above) |
| `agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` | node row added |

All 4 `defaultDateStartEnd` callers pass `isMonthPicker = true` (education.model.ts:27, project.model.ts:62, certificate.model.ts:27, experience.model.ts:103) — no day-picker uses `endDateValid`, so a month compare is safe.

## Command
`npm run test` · `npm run build` · `npm run lint` · `npm run typecheck` (worktree root, per doctrine/MEMORY.md)

## Output
- Red on old code (`model.type.ts` reverted, new specs kept): `npx vitest run src/models` → `Tests  4 failed | 57 passed (61)` (the 4 new same-month tests).
- `npm run test`: `Test Files  76 passed (76)` · `Tests  613 passed (613)`.
- First full run before the fixture fix: `FAIL src/models/experience.model.spec.ts` ×2 (`expected false to be true`) — fixture `startDate: 1, endDate: 2` is a same-month pair; fixed fixture, green since.
- TZ sweep `npx vitest run src/models`: `UTC Tests 61 passed (61)` · `Pacific/Kiritimati Tests 61 passed (61)` · `America/Los_Angeles Tests 61 passed (61)` · (earlier round) `Asia/Ho_Chi_Minh Tests 61 passed (61)`.
- `npm run build`: `✓ built in 4.10s`.
- `npm run lint`: exit 0.
- `npm run typecheck`: 67 `error TS` (≤ 75); 0 lines matching `model.type|endDate.model|experience.model.spec`.

## Live checks
Validator-only change, covered by the model specs (same yup object schema VeeForm builds, `VeeForm.vue:60` `yup.object(object)`). Request body shape unchanged → PROJECT.md body-shape Trap's live API call does not apply. No dev-server check (worktree not served; nothing rendered changed).

## Acceptance
1. ✅ new test, 4 models. 2. ✅ same test + updated "after Start" test. 3. ✅ other #569 tests unchanged and green. 4. ✅ outputs above. 5. ✅ one `//` WHY line, no issue ref.

## Supersedes: none
## Still open
- Merge order: ship #577 (`fix/issue-577-month-picker-rollover`) before or with this. Without it, a rolled-over Start (day 29–31) can land in the same month as End and trip this rule (review #3). Both branches append a row to the active diagram → expect a trivial append conflict when the second one merges.

## Review
`/code-review medium` on the worktree diff:
1. Same-month entries can't be saved → operator decision ("Disallow"), not a defect. Message reuses `endAfterStart` (no new key).
2. Existing same-month records (API accepted, end ms > start ms) now fail on any edit until a date is changed → real consequence of the decision; reported to the operator, not changed.
3. Branch lacks #577 → merge-order note under Still open.
4. `start - 1` no longer exercised the earlier-month path → **fixed** (Dec 2021).
5. `monthIndex` local vs UTC server for legacy near-boundary stamps → new picks are mid-month after #577; noticed, not done.
6. Use `moreThan` once #577 normalizes → rejected: month compare also holds for values the picker didn't re-stamp (same-month watcher skip, imported JSON Resume `fromIsoDate` values at day 1).
7. `monthIndex` built two Dates → **fixed** (one).

## Noticed, not done
- Legacy same-month records need a date change before they can be re-saved (review #2).
- `fromIsoDate` (JSON Resume import) stamps day 1 local midnight (see #577 note).

## Dead ends
- none (fixture failure above was a real same-month pair, fixed by moving the fixture).

## Seal gate
No outward-facing action (no commit/push/API call). Worktree created locally (`git worktree add`), reversible with `git worktree remove`.
