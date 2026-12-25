# 2026-12-25 - issue-576-import-ongoing-enddate
- Worker: implementer · Version 0.1.0 · Node: `issue-576-import-ongoing-enddate` (haven/diagrams/dev-loop.prime-mermaid.md)
- Task: #576 [QC][P1] Importing an ongoing job/education fails: endDate sent as 0. `PageImportLinkedin.vue:138,167` `handleSaveExperience`/`handleSaveEducation` do `val.endDate = +new Date(val.endDate)`; endDate default is null since #569 → ongoing entry sent as `endDate: 0` → API 400. Fix: `if (val.isCurrent) delete val.endDate`; better one shared helper for all 6 call sites (coordinator decision: do the helper here — covers #588 bullet 3, #588 skips it).
- Status: sealed_pending_verifier

## Branch
`fix/issue-576-import-ongoing-enddate` (off `staging` @ fca0df3, linked via `gh issue develop`)

## Hub bytes before
103533

## Feature doc
`doctrine/features/import-cv.md` — Behavior #4 ("Saving creates a NEW entry (`POST <collection>/create`)") — the fix restores it for ongoing entries. No doc change.

## Prior fixes
- `evidence/implementer/2026-12-13/issue-565-current-entry-enddate-plan.md` — #565 added `if (val.isCurrent) delete val.endDate` to the 4 dashboard pages; the 2 import handlers were not touched → this bug.
- `git log --oneline -n 5 -- src/pages/dashboard/PageImportLinkedin.vue` → dea669a, cb2153a, ac15bd1, edf84d9, cbeee55 — none touch the endDate line.

## Acceptance criteria (node)
1. Import save of an ongoing entry (education + experience) sends no `endDate` — new spec in `PageImportLinkedin.spec.ts`, red on old code, green on new.
2. The 6 call sites use one helper `endDatePayload(values, ongoing)` (`src/utilities/index.ts`), unit-tested; existing page specs for the 4 dashboard pages stay green.
3. `npm run test`, `npm run build`, `npm run lint` green; `npm run typecheck` ≤ baseline 75, none in touched files.
4. Prod API (PROJECT.md trap on mocked `updateDoc`): new body → 201, old body (`endDate: 0`) → 400, QA account, records deleted.
5. Matches `features/import-cv.md` Behavior #4.

## Diff
| File | Why |
|---|---|
| `src/utilities/index.ts` | new `endDatePayload(values, ongoing)` — omit endDate if ongoing else `+new Date(...)`; JSDoc holds the WHY (API rejects null and 0) |
| `src/pages/dashboard/PageImportLinkedin.vue` | 2 handlers: `val.endDate = +new Date(val.endDate)` → `endDatePayload(val, val.isCurrent)` (the bug) |
| `src/pages/dashboard/Page{Education,Experience}.vue` | 3 lines + comment → `endDatePayload(val, val.isCurrent)` |
| `src/pages/dashboard/PageProject.vue` | → `endDatePayload(val, val.isWorking)` |
| `src/pages/dashboard/PageCertificate.vue` | → `endDatePayload(val, val.isNoExpiration)` |
| `src/pages/dashboard/PageImportLinkedin.spec.ts` | new test: ongoing import save for both forms omits endDate, keeps `isCurrent: true` |
| `src/utilities/index.spec.ts` | 2 tests for `endDatePayload` |

`git diff --stat`: 8 files changed, 50 insertions(+), 20 deletions(-)

Coverage: `grep -n "endDatePayload" src/pages/dashboard/*.vue` → Experience:71, Certificate:53, Education:80, ImportLinkedin:138, ImportLinkedin:167, Project:81 (+ import line in each) — 6 call sites. Each site already works on a `{ ...values }` copy, so the helper's mutation never touches props.

## Command
`npx vitest run src/pages/dashboard/PageImportLinkedin.spec.ts` (old code via `git stash -- PageImportLinkedin.vue`, then new) · `npm run test` · `npm run build` · `npm run lint` · `npm run typecheck` (doctrine/MEMORY.md)

## Output
Red, old `PageImportLinkedin.vue`:
```
   × PageImportLinkedin > omits endDate for an ongoing imported entry instead of sending 0 (#576) 5ms
     → expected { startDate: 1577836800000, …(6) } to not have property "endDate"
      Tests  1 failed | 9 passed (10)
```
Green, new code (`PageImportLinkedin.spec.ts` + `utilities/index.spec.ts`):
```
 Test Files  2 passed (2)
      Tests  49 passed (49)
```
Full:
```
 Test Files  76 passed (76)
      Tests  618 passed (618)
✓ built in 4.47s
lint_exit=0
67            # npm run typecheck | grep -c "error TS"; grep for touched files → no lines
```
Prod API (`https://nodejs-resume-api-ts.onrender.com/api/v1`, qa.full@example.com, body = what the import now sends, `_id: null`, `isCurrent: true`):
```
education new(no endDate) -> 201 {"success":true,"message":"Thêm mới thành công","data":{"_id":"6b2e6f37ad6671ffe9fe3c92",...,"endDate":null,...
education old(endDate:0) -> 400 {"success":false,"error":{"code":"VALIDATION_ERROR",...,"details":[{"field":"endDate","message":"Ngày kết thúc phải lớn hơn ngày bắt đầu"}]}}
education delete 6b2e6f37ad6671ffe9fe3c92 -> 200
experience new(no endDate) -> 201 {"success":true,"message":"Thêm mới thành công","data":{"company":"QA576",...,"endDate":null,...,"isCurrent":true,...
experience old(endDate:0) -> 400 {... "details":[{"field":"endDate","message":"Ngày kết thúc phải lớn hơn ngày bắt đầu"}]}}
experience delete 6b2e6f39ad6671ffe9fe3c96 -> 200
```

## Acceptance
| Criterion | Evidence |
|---|---|
| 1 ongoing import omits endDate | red `Tests  1 failed \| 9 passed (10)` → green inside `Tests  49 passed (49)` |
| 2 one helper, 6 sites, page specs green | grep above (6 sites); `Tests  618 passed (618)` incl. Page{Education,Experience,Project,Certificate}.spec.ts endDate tests |
| 3 test/build/lint/typecheck | `618 passed`, `✓ built in 4.47s`, `lint_exit=0`, typecheck 67 ≤ 75, 0 in touched files |
| 4 prod API | 201 new / 400 old ×2 collections, deletes 200 |
| 5 import-cv.md Behavior #4 | save creates via `POST <collection>/create` → 201 for ongoing entries |
| comments per code-comments.md | 4 removed inline `//` WHY lines folded into one JSDoc on the exported helper (WHY: API rejects null and 0); no issue refs in source (test title "(#576)" matches the existing "(#569)" spec naming) |

## Supersedes: none
## Still open
#588 bullet 3 (endDate helper) is done here; #588's other bullets stay open on their own node.

## Review
`/code-review medium` done inline (8-file diff; touched files + callers): order kept in each `handleUpdate` (startDate → endDate → flag default → payload); Experience still runs `careerBreakPayload` after; `isCurrent: false` default still set after the helper, so a finished entry still gets `false`. No findings.

## Noticed, not done
none

## Dead ends
- First prod probe sent no `_id` → 400 `{"field":"_id","message":"ID là bắt buộc"}` for both bodies (probe shape error, not the fix). Re-sent with `_id: null` as `useDocument` does.

## Seal gate
none for code. Prod API probe = writes on QA test account only (per memory qa-test-accounts), both records deleted (200).
