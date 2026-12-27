# 2026-12-27 - issue-566-download-profile-label (verifier)
- Worker: verifier · Node: `issue-566-download-profile-label` · New PM status: stays IN_PROGRESS (REOPEN)
- Note audited: `agent-hub/evidence/implementer/2026-12-27/issue-566-download-profile-label-plan.md`
- Branch named: `fix/issue-566-download-cv-classic` (not main/staging) - NoMainEdit OK

## Isolation proof
Spawned as a fresh subagent from the Agent tool with task "Run /worker verifier ... issue-566-download-profile-label"; blank context, did not write the diff.

## Reasoning
- Command/output: test 76 files / 620 passed, lint exit 0, typecheck 67 <= baseline 75 with no hits in touched files, build green - matches doctrine/MEMORY.md, output verbatim, not cut. OK.
- Branch, Feature doc, Feature doc changed (operator scope answer cited), Prior fixes, Review, Supersedes, Dead ends: present.
- Live check evidences criteria 1, 2 (header aria-label/title), 3 (Header reads store only, per Review).
- Forbidden states: none hit (no main edit, outward action none).

## Missing
1. No `## Acceptance` table (evidence/README.md format). The note lists criteria 1-6 but maps none to a cited evidence line, so criteria 4 (keys in both vi and en: only "keys present" claimed, no grep/diff output) and 6 (matches Behavior #12 / #6-#7 unchanged) have no citable proof.
2. Required "comments per code-comments.md" row absent (verify_seal step 6, always).
3. Criterion 2 names the account-menu item text; the live output cites only the header button aria-label/title, not the menu item.
4. No `## Seal gate` section (should be "none").
5. Criterion 5 asks the spec to cover "name resolution"; note only says the 2 tests exist - fine - but the coverage claim for criterion 3 ("never fetches") has no search/network output, only reasoning.

Fix: add `## Acceptance` (Criterion | Evidence with cited output lines incl. en key grep, menu item DOM output, comments row), add `## Seal gate: none`. No code change appears needed.

## Re-run
none - audit-only; REOPEN on missing note sections per Re-run scope.

## Coordinator message (received after the verdict was written)
Coordinator stated: the `(#566)` refs were removed from the 4 new code comments, and a post-change run gave `Tests 6 passed (6)` on useActiveProfile.spec.ts and lint exit 0. This is not yet in the implementer note (EvidenceOnly), so it does not change the verdict. It does not remove the Missing items above; the addendum must go into the note together with the `## Acceptance` table (comments row can cite it).
