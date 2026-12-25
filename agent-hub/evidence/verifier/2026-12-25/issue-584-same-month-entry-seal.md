# 2026-12-25 - issue-584-same-month-entry - SEAL
- Worker: verifier · Node: `issue-584-same-month-entry` · New PM status: SEALED
- Note audited: `evidence/implementer/2026-12-25/issue-584-same-month-entry-plan.md`
- Branch: `fix/issue-584-same-month-entry` (off staging, not main/staging) - NoMainEdit ok.

## Isolation proof
Fresh subagent spawned by the /todo coordinator for "verify issue-584-same-month-entry"; no implementer context.

## Reasoning
1. Same-month, both pick orders, 4 models: red on old code `4 failed | 57 passed (61)`, green after; `npm run test` `Tests 613 passed (613)`. Cited.
2. Next month w/ earlier day passes, earlier month fails: new spec + updated "after Start" test (Dec 2021 / Feb 2022); TZ sweep UTC/Kiritimati/LA/HCM all 61 passed.
3. #569 rules unchanged: other endDate tests green; only the `then` branch changed.
4. build `built in 4.10s`, lint exit 0, typecheck 67 `error TS` (baseline 75), 0 hits in changed files. Commands match doctrine/MEMORY.md.
5. Comments: one `//` WHY line, no issue ref (code-comments.md row).
6. Feature doc ux-polish-569 cited; Behavior 1a change has the operator's recorded answer ("Disallow"). Caller coverage claim (4 `defaultDateStartEnd` callers, all month pickers) cites file:line.
7. Review present; findings fixed or recorded; no output cut. Forbidden states: none hit. Seal gate: no outward action. Supersedes: none.
- Residual (not a reopen): merge #577 first/with this (see note's Still open).

## Re-run
none - audit-only; verbatim output, matching commands, no outward-facing action.

## SEAL bookkeeping
Row archived and collapsed to pointer; oldest pointer (#423) dropped, 20 remain; feature doc `Last verified` set to 12b45f5 (fix SEAL, Status unchanged).
