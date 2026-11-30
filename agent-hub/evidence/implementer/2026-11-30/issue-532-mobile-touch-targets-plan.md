# 2026-11-30 - issue-532-mobile-touch-targets

- Worker: implementer · Version: 0.1.0
- Node: `issue-532-mobile-touch-targets` on `haven/diagrams/dev-loop.prime-mermaid.md` (new row, IN_PROGRESS → sealed_pending_verifier)
- Branch: `feature/issue-532-mobile-row-action` (off `staging` @ `6ae90c7`, linked to #532 via `gh issue develop`)
- Task (verbatim): GitHub issue #532 "Mobile: row action buttons and skill-chip remove are below the 40px touch target" — Fix: below `sm`, either collapse the row actions into one "⋯" menu with 40px items, or give each button 40px and set delete apart after a gap. Also enlarge the chip "×" hit area. Acceptance: every row action and chip remove target is at least 40px at 375px.

## Hub bytes before: 103034

## Feature doc: doctrine/features/mobile-touch-targets.md
Draft by analyst (`evidence/analyst/2026-11-30/issue-532-mobile-touch-targets-spec.md`), Q1–3 answered by the operator 2026-11-30 (40px buttons, no menu; all four extra controls in scope; `ms-2` delete gap). No open question. No contradiction with the doc.

## Diff
| File | Why |
|---|---|
| `src/lib/button.lib.js` | New `touch` option: appends `max-sm:h-10 max-sm:w-10` (icon-only) / `max-sm:h-10` (text) after the size class → 40px below `sm`, size unchanged from `sm` up (B1, B3, B4, B6). |
| `src/components/global/Button.vue` | `touch` Boolean prop passed to `buttonClass`. |
| `src/components/global/ItemActions.vue` | `touch` on all 4 buttons; delete gets `class="max-sm:ms-2"` → 4px slot gap + 8px = 12px (B1, B2). Colors/aria/title/disabled/emits untouched (B7). |
| `src/components/global/ItemTemplate.vue` | Action slot `max-w-full`: the slot is `shrink-0`, so its inner `flex-wrap` never wrapped and Application's row (badges + 6 buttons) overflowed the page at 375px — pre-existing (408px with 32px buttons), worse at 40px (464px). Capping at row width lets it wrap (B8, edge case "actions wrap, never overflow"). |
| `src/pages/dashboard/PageApplication.vue` | `linkBtn`/`viewBtn` get `touch: true` (B3). |
| `src/pages/dashboard/PageSkills.vue` | Skill name button `max-sm:h-10` (review finding 2). Group rename/delete: `touch`, wrapped in `<span class="ms-auto flex items-center gap-2 max-sm:gap-3">` so the pair wraps together (without it, at 375px the 309px header wrapped delete alone onto the next line, gap −305) and is 12px apart below `sm`, 8px from `sm` up (unchanged) (B4). Skill chip `max-sm:h-10`; "×" `justify-center max-sm:-me-2.5 max-sm:h-10 max-sm:w-10` (B5). |
| `src/components/PickedSkills.vue` | Same chip/"×" classes as PageSkills (B5). |
| `src/components/GroupTags.vue` | Tag `max-sm:h-10 max-sm:pe-0`, "×" `justify-center max-sm:h-10 max-sm:w-10` (B5). |
| `src/lib/button.lib.spec.ts` | New test: `touch` adds the `max-sm` 40px classes and keeps the base size; no `touch` → no `max-sm:`. |
| `doctrine/features/INDEX.md` | Analyst's index row (pass 0). |

## Command
`npm run test` · `npm run lint` · `npm run typecheck` · `npm run build` (repo root, from `doctrine/MEMORY.md`)

## Output
- test (final run): ` Test Files  70 passed (70)` / `      Tests  548 passed (548)`
- lint: `lint exit 0`
- typecheck: `68` errors total (`grep -c "error TS"`), baseline 75 → ≤ baseline. Touched files: 2 hits, both `src/components/global/ItemTemplate.vue(47,31|47,85): error TS2551: Property 'image' does not exist on type 'Props'` — pre-existing: same 2 lines and same total 68 with the diff stashed (`git stash` → typecheck → `git stash pop`). Line 47 is not changed by this diff (only line 57's class).
- build: `✓ built in 4.43s`

## Manual (npm run dev :5173, Claude-started, stopped after; Playwright; `qa.full@example.com` only)
Measured with `getBoundingClientRect()`, final code:
- 375px, every `[class*="max-sm:h-10"]` control + every `.item` action / `td button`: experience 20, education 4, project 12, reference 3, application 6, profile 3, skills 63 → all `40x40`, `offscreen: 0`; delete gap (`max-sm:ms-2`) `[12]` on every row page; Skills group pair gap `["12"]` same row (10 groups); `scrollWidth 375` on all.
- 1440px: same pages `32x32`, delete gap `[4]`; Skills group buttons `28x28`, pair gap `8`; skill chips 28px tall, "×" `9.8x13` (unchanged); `scrollWidth 1440`.
- Skill chip "×" vs name button: `disjoint: ["ok"]` for 43 chips at 375 and 1440.
- PickedSkills: picked 1 skill → `"Xóa JavaScript (ES6+) 40x40 chipH=40"`, scrollW 375; removed it again via the "×" → 0 picked.
- GroupTags: typed tag "QA532" → `"Xóa thẻ QA532 40x40 tagH=40"` at 375, `9x12 tagH=20` at 1440; removed via "×" → 0 tags, no group created.
- Taps at 375: Application edit → modal `Sửa: QA532 Touch Co`; duplicate → `Nhân bản: QA532 Touch Co`; delete → Swal `Xóa mục này?`; Experience view → detail modal; Skills chip "×" → confirm (no edit modal), cancelled, skill still present.
- qa.full has no Award/Certificate entries (empty state); Reference + Application had none → created `QA532 Reference` / `QA532 Touch Co` for the run and deleted both after (`leftQA532: 0`). Award/Certificate use the same `ItemTemplate` + `ItemActions` as Experience/Education/Profile, not measured live.
- Skills "personal" tab: its table edit/delete are 28x28 — not in the doc's scope (see Noticed).

## Acceptance
| Criterion | Evidence |
|---|---|
| build + lint exit 0; test passes | `✓ built in 4.43s`; `lint exit 0`; `548 passed` |
| 375px: every row action (ItemActions + Application view/download/job-link) ≥ 40x40 on Experience, Education, Project, Award, Certificate, Reference, Application, Profile | Manual: all `40x40` on 6 pages with data; Award/Certificate empty on qa.full → shared component, not live-measured |
| 375px: delete − duplicate = 12 (±1); Skills group delete − rename = 12 (±1) | `[12]` every row page; group pair `12` |
| 375px Skills: group buttons, chip/picked/tag "×" ≥ 40x40; chip "×" and name disjoint | 63 controls `40x40`; picked `40x40`; tag `40x40`; `disjoint ok` |
| 1440px: 32x32 row buttons, 28x28 group buttons, chips 28px, delete gap 4 | Manual 1440 numbers above |
| 375px: `scrollWidth <= 375` on each page | 375 on all measured pages (Application fixed via ItemTemplate `max-w-full`) |
| 375px taps give the same result | Manual taps above |
| Behavior 7 (colors, aria, title, disabled, events, delete confirm) | diff only adds size/margin classes + `touch`; Swal confirm seen live |
| Typecheck ≤ baseline, none new in changed files | 68 ≤ 75; 2 hits pre-existing (stash comparison) |
| Review findings handled | `## Review` (1 fixed, 1 false positive, 6 → Noticed) |
| comments per code-comments.md | 3 new comments, WHY-only, no issue refs: `button.lib.js` touch line, `Button.vue` prop, `PageSkills.vue` pair wrap |

## Supersedes: none
`grep "#532\|issue-532" haven/diagrams/dev-loop.prime-mermaid.md` → only this node.

## Review
`/code-review medium` (forked, uncommitted diff) → 8 findings:
1. `VeeFormGeneralInformationUpdate.vue:194` row edit/delete stay 28px (Skills personal tab / general-info table) → real, but the feature doc's scope does not list it ("other controls not listed above" are Out of scope) → `## Noticed, not done`.
2. `PageSkills.vue:278` chip name button (edit) only text-high inside the 40px chip next to the 40px "×" → mis-tap risk toward delete → **fixed**: name button `max-sm:h-10` (height only; widths unchanged, so the measured `disjoint ok` still holds). Re-run after fix: `lint exit 0`, `✓ built in 4.17s`, `Tests  548 passed (548)`, typecheck `68`. Not re-measured live (dev server already stopped; class-only height change).
3. `PageSkills.vue:265` group "Add skill" (`size="sm"`) stays 28px → not in the doc's list (rename/delete only) → Noticed.
4. `GroupTags.vue:14` tag "+" add button 32px → not in the doc's list → Noticed.
5. `ItemActions.vue:56` `max-sm:ms-2` indents delete if it wraps to a new line / widens Reference table → false positive for the measured data: delete gap 12 same row on every page incl. Application (6 buttons), Reference `scrollWidth 375`. A wrapped-first delete would only be indented 8px, no overflow → accepted.
6–8. Cleanup (three chip patterns / duplicated chip "×" class string / `touch` redundant with `lg`, spacing done per caller) → out of SmallestDiff scope → Noticed.

## Noticed, not done
- Skills "personal" tab table edit/delete buttons are 28x28 at 375px (`td.w-24` in the general-information table) — same touch-target problem, not listed in the feature doc → follow-up issue.
- Review 1/3/4: Skills personal-tab table edit/delete (28px), group "Add skill" (28px), GroupTags "+" (32px) — same §8 problem, outside the doc → follow-up issue.
- Review 6–8: one shared chip-remove class (`chipRemoveClass` in a lib) would replace 3 hand-rolled chip/"×" patterns.
- `ItemTemplate.vue:47` uses `model.image` while Props type has `img` (pre-existing TS2551 ×2).

## Dead ends
- Skills group delete with `max-sm:ms-1` (gap-2 + 4 = 12): at 375px the 309px header (name + "Add skill" + 2×40px) wrapped delete alone onto the next line (`gap: -305, dTop 1057 vs pTop 1009`) → replaced by the pair wrapper.

## Seal gate
Outward-facing actions: writes to the prod API under the QA account only (temporary Application/Reference/picked skill/group tag, all removed). No commit/push.
