# 2026-12-25 - issue-576-import-ongoing-enddate - SEAL
- Verdict: SEAL · node `issue-576-import-ongoing-enddate` · note `evidence/implementer/2026-12-25/issue-576-import-ongoing-enddate-plan.md`
- Branch: `fix/issue-576-import-ongoing-enddate` (not main/staging) - NoMainEdit ok

## Cited evidence
1. Ongoing import omits endDate: red `Tests  1 failed | 9 passed (10)` on old code, green `49 passed`.
2. One helper, 6 call sites (grep with line numbers); `618 passed` incl. the 4 dashboard page specs.
3. test/build (`built in 4.47s`)/lint exit 0; typecheck 67 <= baseline 75, 0 in touched files.
4. Prod API: 201 new / 400 old on education + experience, records deleted (200). QA account only.
5. import-cv.md Behavior #4 (POST create) restored for ongoing entries; feature doc cited, no doc change.
- Comments per code-comments.md: WHY in one JSDoc, no issue refs in source - ok.
- Review: `/code-review medium` present, no findings. Supersedes: none. Still open: #588 other bullets.
- Output verbatim, not cut. Commands match doctrine/MEMORY.md. Forbidden states: none hit. Seal gate: no outward action for code; QA-account API writes per recorded memory.
- Proportionality: 8 files, helper replaces 6 duplicated lines; coordinator-approved scope.

## Isolation proof
Spawned via /worker verifier, task string "#576 import ongoing entry endDate sent as 0", fresh subagent by /todo coordinator; never saw the implementer's work.

## Re-run
none - audit-only, note output verbatim and matches doctrine.
