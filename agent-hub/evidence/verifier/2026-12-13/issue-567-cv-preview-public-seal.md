# Verdict - issue-567-cv-preview-public
- Worker: verifier · Node: `issue-567-cv-preview-public` · Verdict: SEAL · New PM status: SEALED
- Branch named in note: `fix/issue-567-cv-preview-public` (not main/staging)

## Isolation proof
Spawned via Agent tool as a fresh subagent with task "agent-hub VERIFIER ... Run `/worker verifier` for one node", slug issue-567-cv-preview-public; blank context, did not write the diff.

## Reasoning
1. name > position all themes: live 24px/700 vs 14px/600; 25.6/700; 20.8/700 (note Live check).
2. bullets: live `disc pl=20px` x3 themes + print `disc`; `ol` rule in diff, not observed live (qa.full has no ol) - accepted, same scoped rule.
3. link: spec `links http(s) project links in a new tab, keeps other schemes as text` in 582 passed; live href/target/rel noopener noreferrer.
4. h1: live `h1count: 1`; spec for default h2 / override; callers grep cited (Preview default unchanged).
5. Checks: test 582 passed, build `built in 4.12s`, lint exit 0, typecheck 68 <= baseline 75, none in CvResumeLayout/PagePublicResume. Commands match doctrine/MEMORY.md.
6. Comments per code-comments.md row present; Feature doc, Prior fixes, Review, Supersedes present; no outward-facing action; diff proportional (3 files). Forbidden states: none hit.

## Re-run
none - audit-only; note verbatim, commands match doctrine, no outward-facing action.
