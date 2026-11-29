# Analyst spec — issue #531 (Preview: guide users when the CV is empty)

- Worker: analyst, recipe spec_feature (SPEC mode)
- Branch: feature/issue-531-preview-guide-users (HEAD fdd1ed3)
- Outcome: pass 1 needs_input (Q20–23) → pass 2 spec_ready (operator answers 2026-11-29)

## Task (verbatim)
GitHub issue #531 "Preview: guide users when the CV is empty instead of a blank page with export enabled".
From the UX audit (2026-11-26), verified with `qa.empty`.
**Current:** `/dashboard/preview` for a near-empty profile shows a blank A4 page with only the name and contact line. "Xuất PDF / In", "Xuất JSON Resume" and the Dashboard "Tải CV" are all enabled.
**Impact:** users download an empty PDF, or think the preview is broken.
**Fix:** above the sheet, when the profile is mostly empty (e.g. completion under 30%), show a notice listing the missing sections as links. Reuse `missingSections` from `useProfileCompletion` (depends on the general-info fix).
**Acceptance:** a new account's Preview tells the user what to fill in before exporting.

## Doc path
`doctrine/features/cv-preview-export.md` — UPDATED (no new doc): Behavior 38–43, 3 acceptance criteria, 4 edge cases, 2 out-of-scope rows, Open questions 20–23, Changelog row. INDEX row: issue #531 + status note.

## Sources read
- `doctrine/domains/PROJECT.md`, `doctrine/MEMORY.md`, `doctrine/features/INDEX.md`
- `doctrine/features/cv-preview-export.md`, `doctrine/features/home-overview.md`
- `src/composables/useProfileCompletion.ts`, `src/composables/useCandidate.ts`, `src/pages/dashboard/PagePreview.vue`, `src/pages/dashboard/PagePreview.spec.ts`, `src/pages/home/PageHome.vue` (completion list), `src/i18n/index.ts` (preview/home keys), `DESIGN.md` §5.8–5.9
- `gh issue view 525` — the "general-info fix" dependency: already in code (commit d34ab26 adds `useCandidate({ field: 'generalInformation' })` to `useProfileCompletion`), so #531 is unblocked.

## Code map
- `src/composables/useProfileCompletion.ts:49-97` — `useProfileCompletion()`: `sections` (10, order), `missingSections`, `percent`. Reuse as is.
- `src/composables/useCandidate.ts:31-63` — fetch-on-mount; result ref starts `[]` before load; `loadError` set on failure (edge cases: no flash while loading, failed ≠ empty). No "loaded" flag is exposed today.
- `src/pages/dashboard/PagePreview.vue:14-38` — imports + the section `useCandidate` calls (add `useProfileCompletion` here).
- `src/pages/dashboard/PagePreview.vue:154-188` — template: `.no-print` controls block (155-176), then `.cv-sheet-viewport`/`#cv-print-area` (178-187). Notice goes between them.
- `src/pages/dashboard/PagePreview.vue:232` — `body.cv-print-mode .no-print` print hide rule.
- `src/pages/home/PageHome.vue:170-178` — missing-sections list markup to copy (RouterLink + `$t(section.label)`).
- `src/i18n/index.ts:590-598` (vi) / `1192-1200` (en) — `preview.*` keys; new notice keys go here.
- `src/pages/dashboard/PagePreview.spec.ts:30-40` — `useCandidate` is mocked per field; `useProfileCompletion` reads the real `candidateStore` getters, so the new tests must seed the store or mock `useProfileCompletion`.

## Questions + answers (operator 2026-11-29, relayed by coordinator)
20. Show rule: `percent < 30` / any missing / other → answer: (a) `percent < 30`.
21. Export buttons stay enabled while the notice shows, or disabled → answer: stay enabled.
22. Home "Tải CV" in scope? → answer: out of scope.
23. List all missing sections, show percent? → answer: every missing section (up to 9), no percent / no x/10.

## Isolation proof
Spawned as a fresh analyst subagent with only the issue text + doc pointers from the main session; no implementer reasoning or diff seen (branch was clean at spawn, `git status` clean). All anchors above grep/cat-confirmed in this spawn.
