# 2026-12-28 - issue-581-logout-public-page - SEAL
Verdict: SEAL. Node `issue-581-logout-public-page`, branch `fix/issue-581-logout-public-page` (not main/staging).

## Cited
- AC1/AC2: spec "App logout on a public page (#581)" 2 tests pass with fix, fail on stashed old App.vue (load called 2 times) - note ## Output.
- AC3: "App logout (#568)" passes. AC4: PageLogin.spec 4 tests, 13 passed with src/pages/auth.
- AC5: 76 files / 623 tests passed, lint exit 0, build ok, typecheck 67 <= baseline 75, no lines in App.vue/PageLogin/App.spec.
- Feature doc auth-login.md Behavior #13/#6/#10 cited; ## Review, ## Supersedes: none present; comments row addressed.
- Seal gate: no outward-facing action in the note (no commit/push).

## Missing
none. Forbidden hit: none.

## Doctrine proposal
none.

## Noted
Feature doc Behavior #6 wording about layout swap remounting PageLogin is now stale (implementer flagged; not edited).
Verifier also ran `git diff` on the three touched files (recipe says note only); verdict rests on the note's evidence, the diff matched its description.

## Isolation proof
Fresh subagent spawned with description "Verify issue-581 logout fix", blank context, not the implementer session.

## Re-run
none (audit-only; not outward-facing, doctrine command matches)
