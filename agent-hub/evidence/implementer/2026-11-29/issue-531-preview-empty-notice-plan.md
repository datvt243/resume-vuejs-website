# 2026-11-29 - issue-531-preview-empty-notice

- Worker: implementer · Version: 0.1.0
- Node: `issue-531-preview-empty-notice` on `haven/diagrams/dev-loop.prime-mermaid.md` (IN_PROGRESS → sealed_pending_verifier)
- Branch: `feature/issue-531-preview-guide-users` (off `staging` @ `fdd1ed3`, linked to #531 via `gh issue develop`)
- Task (verbatim): GitHub issue #531 "Preview: guide users when the CV is empty instead of a blank page with export enabled" — Fix: above the sheet, when the profile is mostly empty (e.g. completion under 30%), show a notice listing the missing sections as links. Reuse `missingSections` from `useProfileCompletion`. Acceptance: a new account's Preview tells the user what to fill in before exporting.

## Hub bytes before: 103018

## Feature doc: doctrine/features/cv-preview-export.md
Behavior 38–43 + (#531) acceptance criteria, edge cases, out of scope; analyst spec `evidence/analyst/2026-11-29/issue-531-preview-empty-notice-spec.md`; Q20–23 answered by the operator 2026-11-29 (none open). No contradiction with the doc.

## Diff
| File | Why |
|---|---|
| `src/composables/useProfileCompletion.ts` | `LIST_SECTIONS` table (field, collection, label, route) drives the fetches, the 6 list sections and `loaded`. List sections now read the store (`stored(field)`) instead of each `useCandidate` instance's ref — same data (useCandidate writes the store on fetch/add/remove/reorder). New option `{ fetch = true }`: `false` skips the `useCandidate` calls (PagePreview already loads every section → no duplicate GETs). New `loaded` = `candidate.getId` set (App.vue's candidate fetch) AND every list + `generalInformation` field set in the store (only a successful fetch sets it → covers "no flash while loading" and "failed load ≠ missing", doc Edge cases). |
| `src/pages/dashboard/PagePreview.vue` | `useProfileCompletion({ fetch: false })`; `showEmptyNotice = loaded && percent < 30` (Behavior 38); notice `div.cv-empty-notice.no-print` between controls and `.cv-sheet-viewport`, outside `#cv-print-area` (B40); title + description + one `RouterLink` per missing section, same list markup as PageHome (B39). Export buttons untouched (B42). |
| `src/i18n/index.ts` | `preview.emptyTitle`, `preview.emptyDescription` in vi + en (no `%`). |
| `src/pages/dashboard/PagePreview.spec.ts` | `RouterLink` stub; new describe "mostly empty CV notice (#531)": below threshold (fixture 2/10 = 20%) → notice, 8 links, first `href=/dashboard/information` text `Thông tin cơ bản`, no education link (complete), `no-print`, not inside `#cv-print-area`, no `%`, export buttons not disabled; 3/10 = 30% → no notice; store not loaded → no notice; both locales have the keys. |
| `src/composables/useProfileCompletion.spec.ts` | `loadErrorKind` added to the base mock; `loaded` false until candidate `_id` set, true after; false after a failed load; `fetch: false` → `handleBase` not called, sections read the store. |

Coverage claim "PagePreview + PageHome are the only callers": `grep -rln 'useProfileCompletion()' src` → `useProfileCompletion.spec.ts`, `PageHome.vue`, `PagePreview.vue` (PageHome keeps the default `fetch: true`, unchanged behavior; full suite green).

## Command
`npm run test` · `npm run lint` · `npm run typecheck` · `npm run build` (repo root, from `doctrine/MEMORY.md`)

## Output
- test (final run):
```
 Test Files  70 passed (70)
      Tests  547 passed (547)
```
  (`[Vue warn]: injection "spinner"/"toast" not found` lines in PagePreview.spec are pre-existing: from `useDownloadCv.ts:34` `useHelper()`, printed by the old JSON/A4 tests too.)
- lint: `lint=0` (exit code of `npm run lint`)
- typecheck: `68` errors total (`grep -c "error TS"`), baseline 75 → ≤ baseline. Touched files: `npm run typecheck | grep -E "useProfileCompletion|PagePreview|i18n/index"` → no output. The 6 pre-existing TS2339 in `useProfileCompletion.ts:80-85` (`educations.value` etc. on useCandidate's wide union return) are gone because those lines were replaced by store reads — 74 → 68.
- build: `✓ built in 3.81s`

## Manual (npm run dev :5173, Claude-started, stopped after; debug Chrome :9888 via Playwright, own CDP window; QA accounts only)
Final code, fresh reload of `#/dashboard/preview`, GETs counted with `page.on('request')`:
- `qa.empty@example.com`: `{"notice":true,"links":["#/dashboard/general-information","#/dashboard/skills","#/dashboard/languages","#/dashboard/education","#/dashboard/experience","#/dashboard/project","#/dashboard/award","#/dashboard/certificate","#/dashboard/reference"],"dupGets":[],"gets":{"candidate/visits":1,"candidate/qa.empty@example.com":1,"general-information/":1,"education/":1,"experience/":1,"project/":1,"award/":1,"certificate/":1,"reference/":1,"profile/":1}}`; print media → `"printDisplay":"none"`; clicking "Học vấn" → `#/dashboard/education`.
- Home for qa.empty (earlier run) listed the same 9 missing routes (general-information … reference).
- Earlier run (first version of the diff, same markup): notice text `CV của bạn gần như còn trống / Điền thêm các mục sau trước khi xuất CV:`, `aboveSheet: true`, `insidePrint: false`, `exportDisabled: ["Xuất JSON Resume=false","Xuất PDF / In=false"]`, `scrollW: 1200` (viewport 1200). Screenshot `531-empty.png` (session scratchpad, not committed).
- `qa.full@example.com`: `{"notice":false,"links":[],"dupGets":[], ...each GET 1}`.

## Acceptance
| Criterion | Evidence |
|---|---|
| (#531) PagePreview.spec covers: notice below threshold, one link per missing section with `href` = `to` + translated label; none at/above threshold; `no-print`, outside `#cv-print-area`; export buttons not disabled; no `%` | new describe, 4 tests green within `Tests 547 passed` |
| (#531) Live qa.empty: notice above sheet, links include every section Home lists missing, "Học vấn" → `#/dashboard/education`; qa.full: no notice; print emulation: `display: none` | Manual section above |
| Behavior 38 (`percent < 30`, 0–2 of 10) | `showEmptyNotice`; spec 20% shows / 30% hides |
| Behavior 39 (every missing section, Home order, RouterLink, no %/x-of-10) | spec + live 9 links in Home order |
| Behavior 40 (no-print, not in print area) | spec + live printDisplay none |
| Behavior 41 (live update, language switch) | computed on store + `t()` in template (re-renders on locale change); not separately live-tested |
| Behavior 42 (export stays enabled) | spec + live `exportDisabled` all false |
| Behavior 43 (all entries, ignores selected profile) | reads unfiltered store, same composable as Home |
| Edge: no flash while loading / failed load ≠ missing | `loaded` (spec "not loaded → no notice", composable spec failed load → `loaded` false) |
| Every new i18n key in vi + en; lint + build pass | spec "both languages"; `lint=0`; `✓ built in 3.81s` |
| Typecheck ≤ baseline, none in changed files | 68 ≤ 75, grep of touched files → none |
| comments per code-comments.md | new comments WHY-only (`fetch: false` JSDoc, `loaded` invariant, notice purpose); `git diff -U0 -- src \| grep "^+.*531" \| grep -v spec` → no output (issue refs only in spec test names, as existing specs do) |

## Supersedes: none
(`grep -n "#531" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row)

## Review
`/code-review medium` on the first version of the diff (which added a module-level in-flight request Map to `useCandidate` to stop PagePreview + useProfileCompletion double-fetching), 9 findings:
1. `loaded` ignored the candidate's own info (App.vue fetch) → notice could misjudge on a cold start — **fixed**: `loaded` requires `candidate.getId`; spec asserts false before `_id`.
2. In-flight Map not keyed by user / not cleared on logout → cross-account data — **fixed by removal**: Map dropped, `useCandidate.ts` reverted to base; duplicates avoided by `fetch: false` instead.
3. `loaded` (store) vs `sections` (instance refs) could disagree for a render — **fixed**: sections read the store too.
4. Shared request owned by first caller's spinner/toast — **fixed by removal** (same as 2).
5. Altitude: 14 useCandidate instances + global Map — **fixed**: `fetch: false`, PagePreview's own loads fill the store.
6. Field list duplicated in `loaded` — **fixed**: `LIST_SECTIONS` drives fetch, sections and `loaded`.
7. Notice ignores the selected CV profile — **false positive vs spec**: Behavior 43 + doc Edge case ("notice follows completion only").
8. `role="status"` live region around a link list — **fixed**: role removed (plain block, selected by `.cv-empty-notice`).
9. Template uses `t()` not `$t()` — **false positive**: CLAUDE.md allows `t` for components mounted in specs; PagePreview's whole template already uses `t()`.
Live re-run after the fixes (Manual section) shows each GET once (`dupGets: []`).

## Dead ends
- Module-level in-flight dedupe Map in `useCandidate.getData` — worked (547 tests, 1 GET in spec) but review findings 2/4/5 (cross-account reuse, spinner ownership, shared-infra special case); reverted (`git checkout -- src/composables/useCandidate.ts src/composables/useCandidate.spec.ts`).
- First live probe right after Chrome launch: `NO NOTICE` after a 60s wait — Render cold start; on the warm server a reload showed the notice in 2326 ms.

## Noticed, not done
- `doctrine/MEMORY.md` Typecheck `baseline: 75` is now stale (base measures 74, this branch 68); not edited here — verifier may lower it on SEAL.
- Playwright clicks in the shared debug Chrome stall when `document.visibilityState === 'hidden'` even in an own CDP window; `element.click()` via `evaluate` worked (memory `shared-debug-browser-hidden-tab`).
