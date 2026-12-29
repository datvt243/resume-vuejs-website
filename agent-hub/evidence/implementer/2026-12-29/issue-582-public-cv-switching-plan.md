# 2026-12-29 - issue-582-public-cv-switching
- Worker: implementer · Version 0.1.0 · Node: `issue-582-public-cv-switching` (haven/diagrams/dev-loop.prime-mermaid.md, row added IN_PROGRESS)
- Task: #582 [QC][P2] Public CV: switching slugs mid-load shows the wrong CV or 'not found'. Open /resume/a, move to /resume/b before A returns → late A replaces B. Fix: ignore stale responses, reset notFound on success.
- Status: sealed_pending_verifier

## Branch
`fix/issue-582-public-cv-switching` (off `staging` @ 4c5315a, linked via `gh issue develop`)

## Hub bytes before
103557

## Feature doc
`doctrine/features/public-resume.md` Behavior #2 ("On load (and again whenever only the slug changes) … calls `GET api/me/<slug>`"), #4 (not found), #5 (success renders), #6 (visit after a successful load). The fix makes the shown result belong to the CURRENT slug; no contradiction with the doc, no doc edit.

## Root cause
`watch(() => route.params.slug, load, { immediate: true })` starts a new `load` per slug, but nothing stopped an older `load` from writing `data`/`notFound`/`loading` when its response arrived after the newer one. Shown by the new spec failing on the old file (`Received: "api/me/alice"` under `/resume/bob`).
The issue's "success never resets `notFound`" is the same race: `load` already resets `notFound = false` at its start, so a stuck `notFound` only came from a late failed A landing after B. Dropping stale responses covers it; no separate reset needed.

## Prior fixes
- `git log --oneline -n 6 -- src/pages/public/PagePublicResume.vue` → aedff82 (#569 not-found title), 376b079, 6792121 (#533 title), 75ef6f4 (#453 owner visit), 8bd0777 ("reload the public CV when the slug changes" — added the watch, no stale guard), cbeee55.
- The existing `route.params.slug === identifier` title guards (#533/#569) only protect the tab title, not `data`/`notFound`, and fail for A→B→A. Kept as-is (they still cover leaving the route entirely).

## Acceptance criteria (node)
1. A slower earlier slug's response — success or failure — arriving after the newer slug loaded changes nothing: newer CV still shown, no not-found block, title stays the newer name. Matches `public-resume.md` Behavior #2/#4/#5.
2. A stale success records no visit (return happens before the visit POST — Behavior #6 only for the shown CV).
3. Existing slug-change, lang, visit and title specs still pass.
4. `npm run test`, `npm run lint`, `npm run build` green; `npm run typecheck` ≤ baseline 75, none in the touched file.

## Diff
| File | Why |
|---|---|
| `src/pages/public/PagePublicResume.vue` | module-level `let latestLoad = 0`; `load` takes `const loadId = ++latestLoad`; after the `await`, `if (loadId !== latestLoad) return`; `catch` and `finally` only act when `loadId === latestLoad`. +7/−2. |
| `src/pages/public/PagePublicResume.spec.ts` | `it.each` (late A succeeds / late A fails): A's request held on a manual promise, push B, B renders, then resolve A → B still shown, no `.no-data`, title `Bob B · Resume`. |

```diff
+// bumped per load: a slow response for a slug the user already left must not overwrite the newer one
+let latestLoad = 0
@@ async function load(identifier) {
+    const loadId = ++latestLoad
@@
+        if (loadId !== latestLoad) return
         if (!res?.success || !res?.data) {
@@
-        showNotFound(identifier)
+        if (loadId === latestLoad) showNotFound(identifier)
     } finally {
-        loading.value = false
+        if (loadId === latestLoad) loading.value = false
```
Request counter chosen over AbortController: `_axios` callers pass no `signal` anywhere; a counter needs no change to `services/axios.ts`. `latestLoad` is declared above the `immediate` watch, so no TDZ on first load.

## Command
`npm run test` · `npm run lint` · `npm run typecheck` · `npm run build` (doctrine/MEMORY.md, repo root)

## Output
Old `PagePublicResume.vue` stashed, `npx vitest run src/pages/public/PagePublicResume.spec.ts`:
```
   × PagePublicResume — slug change in the same tab > ignores a slow earlier slug that succeeds after the new one loaded (#582) 10ms
   × PagePublicResume — slug change in the same tab > ignores a slow earlier slug that fails after the new one loaded (#582) 4ms
AssertionError: expected 'api/me/alice' to be 'api/me/bob' // Object.is equality
Expected: "api/me/bob"
Received: "api/me/alice"
      Tests  2 failed | 10 passed (12)
```
With the fix:
```
 ✓ src/pages/public/PagePublicResume.spec.ts (12 tests) 55ms
      Tests  12 passed (12)
```
Full gate:
```
 Test Files  76 passed (76)
      Tests  626 passed (626)
✓ built in 4.38s
```
Lint: first run `exit 1` — `PagePublicResume.spec.ts 167:27 error 'v' is defined but never used` (my new spec); renamed to `_v`, re-run → `lint exit 0`, spec `Tests 12 passed (12)`.
Typecheck: `npm run typecheck 2>&1 | grep -c "error TS"` → `67` (baseline 75); `| grep -c PagePublicResume` → `0`.

## Acceptance
| # | Criterion | Evidence |
|---|---|---|
| 1 | Late earlier slug (ok/fail) ignored | new `it.each` ✓ both; ✗ on old code (`api/me/alice` shown under bob) |
| 2 | Stale success → no visit | `if (loadId !== latestLoad) return` sits before `data.value = res.data` and the visit POST (diff above); not separately asserted in the spec |
| 3 | Existing specs | 12/12 in the file, 626/626 overall |
| 4 | Gate | ## Output: lint exit 0, build ✓, typecheck 67 ≤ 75, 0 in the touched file |
| — | Comments per code-comments.md | One why-comment on `latestLoad`, English, one line, no issue ref (code-comments.md). Test name carries `#582` like neighbours (`#569`). |

## Review
Inline review (diff +7/−2 in one function; read the whole component + its spec):
- Leaving `/resume/*` mid-load: component unmounts, `latestLoad` unchanged, the old load may still write refs of the unmounted instance — harmless (no render), title still guarded by the existing slug check. Pre-existing, unchanged.
- Same slug twice (A→B→A): the first A is dropped, the second A wins — correct, unlike a slug-equality guard.
- `lang`/`profile` query changes don't re-trigger `load` (watch is on slug only) — pre-existing, out of scope.
- Request body/URL unchanged → the PROJECT.md "mocked specs vs API validator" trap does not apply; no live API call made.
No correctness/security finding.

## Supersedes: none
`grep -n "582" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row (line 98).

## Noticed, not done
- No live `npm run dev` check: the race needs a slow backend response; reproduced deterministically in the spec instead. No visual change.
- The old request isn't cancelled (still downloads); only its result is ignored.

## Dead ends
none

## Comment fix
Removed the `#582` ref from the `latestLoad` comment (code-comments.md: no `(#N)` refs). Re-run after: `Tests  12 passed (12)`, `lint exit 0`, build `✓ built`.
