# 2026-12-28 - issue-583-retrying-failed-duplicate
- Worker: implementer · Version 0.1.0 · Node: `issue-583-retrying-failed-duplicate` (haven/diagrams/dev-loop.prime-mermaid.md, row added IN_PROGRESS)
- Task: #583 [QC][P2] Retrying a failed duplicate overwrites the original entry. After a duplicate's first save fails, Save again sends PUT to the original. Fix: clear `_id` for clones at submit time, not only on open.
- Status: sealed_pending_verifier

## Branch
`fix/issue-583-retrying-failed-duplicate` (off `staging` @ 18feb3e, linked via `gh issue develop`)

## Hub bytes before
103547

## Feature doc
`doctrine/features/cv-timeline-sections.md` Behavior #3 (Duplicate: "saving creates a NEW entry and leaves the original") and `doctrine/features/cv-simple-sections.md` Behavior #3 (Duplicate: saving creates a new entry). The fix restores both on a retry.

## Root cause
Every list page's `handleUpdate` did `if (isDuplicating.value) { data._id = null; isDuplicating.value = false }` BEFORE `await updateDoc(...)`. The flag was cleared even when the save failed (modal stays open, hidden `_id` still the source id), so the second Save skipped the `_id = null` and `useDocument.updateDoc` sent PUT on the original (`src/composables/useDocument.ts:70`, `_id` truthy → `put`/`update`). Proven by the new spec failing on the old `PageExperience.vue` (second call `_id: "e2"`).

The issue names 4 pages; grep `if (isDuplicating.value) {` found the same code in 8: Experience, Education, Project, Certificate, Award, Reference, Application, Profile. Fixed in all 8 (same root cause, same line).

## Prior fixes
- `git log --oneline -3 -- src/pages/dashboard/PageExperience.vue` → a0b4e0c, 8b4afeb (endDate, #565/#569), 228cd8c — none touch the duplicate flag. Pattern dates from #60 (comment block in each page).

## Acceptance criteria (node)
1. Duplicate → first save fails → second save still sends no `_id` (POST/create), in every page with the duplicate flow — matches cv-timeline-sections Behavior #3 / cv-simple-sections Behavior #3.
2. Edit/Create unaffected: every modal opener (`showModalEditDoc`, `showModalCreateDoc`, `showModalDuplicateDoc`) still sets the flag itself.
3. `npm run test`, `npm run lint`, `npm run build` green; `npm run typecheck` ≤ baseline 75, none in touched files.

## Diff
| File | Why |
|---|---|
| `src/pages/dashboard/Page{Experience,Education,Project,Certificate,Award,Reference,Application,Profile}.vue` | delete `isDuplicating.value = false` inside `handleUpdate` (1 line each). The flag now lives until the next modal opener resets it. |
| `src/pages/dashboard/PageExperience.spec.ts` | `ExperienceItem` stub emits `onDuplicate` (`.dup`); new describe "#583 retrying a failed duplicate": duplicate, submit twice with the mock never calling success → both calls `_id: null`. |

No new comment: the existing #60 block comment above `isDuplicating` ("xoá `_id` ngay trước khi gọi updateDoc để tạo bản ghi MỚI") stays true.

## Command
`npm run test` · `npm run lint` · `npm run typecheck` · `npm run build` (doctrine/MEMORY.md, repo root)

## Output
Old `PageExperience.vue` stashed, spec run:
```
   × PageExperience — #583 retrying a failed duplicate > still creates a new entry (POST, no _id) on the second save after the first failed 10ms
- Expected
+ Received
+   "e2",
      Tests  1 failed | 13 passed (14)
```
With the fix, `npx vitest run src/pages/dashboard/PageExperience.spec.ts`:
```
 Test Files  1 passed (1)
      Tests  14 passed (14)
```
Full gate:
```
 Test Files  76 passed (76)
      Tests  624 passed (624)
lint exit 0
✓ built in 3.91s
```
Typecheck: `npm run typecheck 2>&1 | grep -c "error TS"` → `67` (baseline 75); `grep "error TS" | grep -c "src/pages/dashboard/Page"` → `0`.

## Acceptance
| # | Criterion | Evidence |
|---|---|---|
| 1 | Retry after failed duplicate still POSTs | spec ✓ `[null, null]`; ✗ on old code (`"e2"`). Other 7 pages: `## Coverage (round 2)` — `grep -rln isDuplicating src` = exactly the 8 pages; diff hunks = one deleted line each, all inside `handleUpdate`; after the fix the only `isDuplicating` code in each `handleUpdate` is the `if (isDuplicating.value) {` guard. Not spec'd per page. |
| 2 | Openers still set the flag | `## Coverage (round 2)` function-annotated grep: each of the 8 pages has `false` in `showModalEditDoc` + `showModalCreateDoc`, `true` in `showModalDuplicateDoc`, nothing else assigns it. `handleUpdate` is only bound via VeeForm `:submit-fn` (grep below). Full suite green (624). |
| 3 | Gate | ## Output: 624 passed, lint exit 0, build ✓, typecheck 67 ≤ 75, 0 in touched pages |
| — | Comments per code-comments.md | No comment added/changed; existing #60 comment still accurate. Spec test name carries `#583` like neighbours (`#442`, `#559`). |

## Review
Inline review (diff is 8 one-line deletions; read each `handleUpdate` + openers + `useDocument.updateDoc`):
- After a successful duplicate save the flag stays `true` while the modal hides; the modal title still reads "Duplicate…" during the hide, then any reopen resets it. No finding.
- Request body shape unchanged (same `_id: null` the first duplicate save already sent) → the PROJECT.md "mocked specs vs API validator" trap does not apply; no live API call made.
- Import handlers (LinkedIn/JSON) don't use `isDuplicating`. No finding.

## Supersedes: none
`grep "583" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Noticed, not done
- No live `npm run dev` check: logic-only change, shown by the spec; no route/visual change.
- Only Experience has a #583 spec; other 7 pages rely on the identical diff.

## Dead ends
none

## Coverage (round 2)
REOPEN round 1 (`evidence/verifier/2026-12-28/issue-583-retrying-failed-duplicate-reopen.md`): grep output was referenced but not pasted. Pasted here, no code change this round.

`grep -rln "isDuplicating" src | sort`:
```
src/pages/dashboard/PageApplication.vue
src/pages/dashboard/PageAward.vue
src/pages/dashboard/PageCertificate.vue
src/pages/dashboard/PageEducation.vue
src/pages/dashboard/PageExperience.vue
src/pages/dashboard/PageProfile.vue
src/pages/dashboard/PageProject.vue
src/pages/dashboard/PageReference.vue
```
`git diff -U0 src/pages/dashboard/*.vue | grep -E "^(\+\+\+|@@)"` (each hunk = the single deleted line `isDuplicating.value = false`):
```
+++ b/src/pages/dashboard/PageApplication.vue
@@ -110 +109,0 @@ async function handleUpdate(values) {
+++ b/src/pages/dashboard/PageAward.vue
@@ -57 +56,0 @@ async function handleUpdate(values) {
+++ b/src/pages/dashboard/PageCertificate.vue
@@ -60 +59,0 @@ async function handleUpdate(values) {
+++ b/src/pages/dashboard/PageEducation.vue
@@ -87 +86,0 @@ async function handleUpdate(values) {
+++ b/src/pages/dashboard/PageExperience.vue
@@ -78 +77,0 @@ async function handleUpdate(values) {
+++ b/src/pages/dashboard/PageProfile.vue
@@ -124 +123,0 @@ async function handleUpdate(values) {
+++ b/src/pages/dashboard/PageProject.vue
@@ -91 +90,0 @@ async function handleUpdate(values) {
+++ b/src/pages/dashboard/PageReference.vue
@@ -50 +49,0 @@ async function handleUpdate(values) {
```
Every `isDuplicating` write/guard after the fix, with its enclosing function (awk over each page, `[fn]` = nearest preceding `function` line):
```
PageExperience.vue:48 [] if (isDuplicating.value) return t('form.duplicateTitle', { name })
PageExperience.vue:76 [handleUpdate] if (isDuplicating.value) {
PageExperience.vue:95 [showModalEditDoc] isDuplicating.value = false
PageExperience.vue:107 [showModalCreateDoc] isDuplicating.value = false
PageExperience.vue:168 [showModalDuplicateDoc] isDuplicating.value = true
PageEducation.vue:85 [handleUpdate] if (isDuplicating.value) {
PageEducation.vue:103 [showModalEditDoc] isDuplicating.value = false
PageEducation.vue:114 [showModalCreateDoc] isDuplicating.value = false
PageEducation.vue:148 [showModalDuplicateDoc] isDuplicating.value = true
PageProject.vue:89 [handleUpdate] if (isDuplicating.value) {
PageProject.vue:132 [showModalEditDoc] isDuplicating.value = false
PageProject.vue:146 [showModalCreateDoc] isDuplicating.value = false
PageProject.vue:179 [showModalDuplicateDoc] isDuplicating.value = true
PageCertificate.vue:58 [handleUpdate] if (isDuplicating.value) {
PageCertificate.vue:70 [showModalEditDoc] isDuplicating.value = false
PageCertificate.vue:82 [showModalCreateDoc] isDuplicating.value = false
PageCertificate.vue:91 [showModalDuplicateDoc] isDuplicating.value = true
PageAward.vue:55 [handleUpdate] if (isDuplicating.value) {
PageAward.vue:67 [showModalEditDoc] isDuplicating.value = false
PageAward.vue:78 [showModalCreateDoc] isDuplicating.value = false
PageAward.vue:87 [showModalDuplicateDoc] isDuplicating.value = true
PageReference.vue:48 [handleUpdate] if (isDuplicating.value) {
PageReference.vue:59 [showModalEditDoc] isDuplicating.value = false
PageReference.vue:68 [showModalCreateDoc] isDuplicating.value = false
PageReference.vue:77 [showModalDuplicateDoc] isDuplicating.value = true
PageApplication.vue:108 [handleUpdate] if (isDuplicating.value) {
PageApplication.vue:120 [showModalEditDoc] isDuplicating.value = false
PageApplication.vue:132 [showModalCreateDoc] isDuplicating.value = false
PageApplication.vue:142 [showModalDuplicateDoc] isDuplicating.value = true
PageProfile.vue:122 [handleUpdate] if (isDuplicating.value) {
PageProfile.vue:134 [showModalCreateDoc] isDuplicating.value = false
PageProfile.vue:144 [showModalEditDoc] isDuplicating.value = false
PageProfile.vue:154 [showModalDuplicateDoc] isDuplicating.value = true
```
`grep -n ':submit-fn="handleUpdate"'` — one binding per page, the modal VeeForm: Experience:231, Education:208, Certificate:151, Project:253, Award:134, Reference:136, Profile:196, Application:205.
