# Verdict: REOPEN — issue-534-ui-copy-consistency

- Note: evidence/implementer/2026-12-06/issue-534-ui-copy-consistency-plan.md
- Feature doc: doctrine/features/ui-copy-consistency.md (AC 1-8)
- forbidden_hit: EDIT_UNVERIFIED (AC7 only)

## Reason (specific)
Feature-doc AC7 requires live proof of: Applications row download `title` = "Tải CV"; header account menu at narrow viewport = "Tải CV"; Preview button "In CV" opens the print dialog. The note's own `## Acceptance` AC7 row lists all three under "Gaps" (qa.full has 0 application rows; narrow menu not opened; print dialog not opened) and offers only the i18n value / "handler unchanged" as substitutes. That is reasoning in place of the live evidence the criterion names. One gap is enough (verify_seal step 6, 10).

## Fix to SEAL
Either (a) produce the three live observations (QA account with an application row, e.g. qa.full after adding one, or a narrow viewport via Playwright resize + opening the account menu, and `window.print` call/dialog on Preview), or (b) get the operator to amend AC7 in the feature doc (`## Feature doc changed` with the recorded answer) to accept static evidence for those three items.

## Audited OK (no re-run)
- Branch `feature/issue-534-copy-field-specific` named (NoMainEdit ok); `## Feature doc`, `## Review` (9 findings, each fixed/declined with reason), `## Supersedes: none`, seal gate none: present.
- Command matches doctrine/MEMORY.md: test 563/563, build ok, lint exit 0, typecheck 68 <= 75 baseline with none in changed files; outputs verbatim, not cut.
- AC1-AC6, AC8: cited evidence present (greps with output, live VI/EN captures).
- Comments row: present (1 JSDoc + 2 WHY comments).

## Isolation proof
Spawned as fresh subagent, Agent description "agent-hub VERIFIER worker", task string naming node issue-534-ui-copy-consistency; blank context, did not write the diff.

## Re-run
none — audit-only (default; no exception case applies).
