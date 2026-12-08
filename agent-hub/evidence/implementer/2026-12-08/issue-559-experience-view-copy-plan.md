# 2026-12-08 - issue-559-experience-view-copy

- Worker: implementer · Version: 0.1.0 · Node: `issue-559-experience-view-copy` (haven/diagrams/dev-loop.prime-mermaid.md, IN_PROGRESS)
- Task: `/todo` free-text → #559 "Experience view: add copy buttons for title and description" (https://github.com/datvt243/resume-vuejs-website/issues/559, label `enhancement` → feat)
- Status: sealed_pending_verifier

## Branch
`feature/issue-559-experience-view-copy` (cut from synced `staging` @ 79fdf41 via `gh issue develop 559 --base staging`) — not main/staging.

## Hub bytes before
103090

## Feature doc
`agent-hub/doctrine/features/cv-timeline-sections.md` Behavior #14 (analyst; Q19–Q23 answered by operator 2026-12-08, all recommended defaults). Analyst note: `evidence/analyst/2026-12-08/issue-559-experience-view-copy-spec.md`.

## Diff
| file | why |
|---|---|
| `src/pages/dashboard/PageExperience.vue` | `viewTitle` computed (= old inline modal title `viewDoc.position \|\| experienceTitle(viewDoc)`, now shared by modal title + copy). `viewDescriptionText` = `htmlToText` (existing, `utilities/jsonResume.ts`) of the shown sanitized description with `<li>` prefixed `- `. `copyText()` = `copyPublicLink` pattern (`navigator.clipboard.writeText` → toast `common.copied` success / `common.copyFailed` danger). Ghost sm icon-only `Button` (`fa-solid fa-copy`, i18n aria-label + title, `data-copy`) on the Position dd (job) / break-type dd (break) and in the Description dt, the latter `v-if="viewDescriptionText"`. |
| `src/i18n/index.ts` | `common.copied`, `common.copyFailed`, `crud.experience.copyTitle`, `crud.experience.copyDescription` in vi + en. |
| `src/pages/dashboard/PageExperience.spec.ts` | +5 tests (#559 describe), clipboard mocked, `toast` provided. |
| `agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` | node row added (IN_PROGRESS). |

## Command
From `doctrine/MEMORY.md`, repo root: `npm run test` · `npm run lint` · `npm run typecheck` · `npm run build`. Targeted: `npx vitest run src/pages/dashboard/PageExperience.spec.ts`.

## Output
`npx vitest run src/pages/dashboard/PageExperience.spec.ts`:
```
 Test Files  1 passed (1)
      Tests  11 passed (11)
```
`npm run test`:
```
 Test Files  72 passed (72)
      Tests  576 passed (576)
   Start at  10:48:41
   Duration  9.32s (transform 3.31s, setup 0ms, collect 17.63s, tests 5.29s, environment 23.41s, prepare 3.67s)
```
(576 = 571 at #537 SEAL + 5 new.)
`npm run lint >/dev/null 2>&1; echo "lint exit $?"` → `lint exit 0`.
`npm run typecheck 2>&1 | grep -c 'error TS'` → `68` (baseline 75); `grep -E 'PageExperience|i18n/index'` on the same output → empty.
`npm run build` (tail): `✓ built in 4.11s`. (First run; final run after review fixes in `## Review`.)

Live (reused Vite on :5173 already running — not started by me; debug Chrome :9888 launched by me; account qa.minimal@example.com, reads only; `navigator.clipboard.writeText` wrapped in-page to record calls and still call the real API):
- Job "Frontend Developer (SAPUI5 / TypeScript)": modal h2 = that text; title button (aria-label "Sao chép tiêu đề") copied exactly `Frontend Developer (SAPUI5 / TypeScript)`; description button copied the plain text, first paragraph line then `- Thiết kế OData…` … `- Phối hợp…` then `Stack: SAPUI5, …` (one line per paragraph/list item, bullets `- `, no HTML).
- Career break: h2 `Nghỉ việc tạm thời — Phát triển chuyên môn`; title copy = same string; description copied plain.
- Toast `Đã sao chép` shown after each; real `writeText` resolved (no error recorded).
- API requests during the copy clicks: `[]` (none).
- Screenshot: icons sit right of the position value and right of the "Mô tả" label, neutral ghost style.

## Acceptance
| Criterion (cv-timeline-sections.md, #559) | Evidence |
|---|---|
| (a) job title → `writeText('Dev')`; break title = modal title | tests "copies the job title (position only)…", "copies the career-break title exactly as the modal shows it"; live both |
| (b) VI → `Mô tả`, EN → `Desc`, EN empty → `Mô tả` | test "copies the shown description language as plain text, with fallback" |
| (c) `<p>A &amp; B</p><ul><li>x</li><li>y</li></ul>` → `A & B\n- x\n- y` | same test, case c (+ nested list case d, tag-less `R&D` case e from review) |
| (d) both empty → no description button | test "hides the description button when both languages are empty" |
| (e) success toast `common.copied`; rejected → `common.copyFailed` | tests 1 and "shows an error toast when the clipboard rejects"; live toast |
| i18n keys vi + en; lint + build pass | Diff row i18n (4 keys in each block); outputs above |
| Manual QA: job + break paste as expected, toast, no network | Live bullets above |
| Comments per code-comments.md | one new `/** */` WHY block in `PageExperience.vue` (bullets for job forms; why raw input), one reused `//` WHY (clipboard TypeError) copied from PageInformation; one `//` WHY in spec (shared object restore); no issue refs |

## Supersedes: none
`grep -n "559" agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.

## Review
`/code-review medium` (forked skill run, 9 findings):
1. Nested list `<li>Lead<ul><li>Hiring` → `- Lead- Hiring` (one line) → **fixed**: `<li>` now prefixed `\n- `; spec case d `'- Lead\n- Hiring'`.
2. Tag-less description `R&D team` came out as `R&amp;D team` (DOMPurify escapes, htmlToText's no-tag shortcut doesn't decode) → **fixed**: copy text reads the raw localized value (htmlToText parses with DOMParser = inert doc, only textContent read; same as the JSON Resume export already does); spec case e `'R&D team'`. Render path still `sanitizeHtml` + v-html (unchanged).
3. Career-break title copied in UI language while description follows content toggle → **by spec** (Behavior #14 (1) + Q7/Q19: copy the modal title text, UI language).
4. Job with empty position copies company → **by spec** (Behavior #14 (1): `viewDoc.position || experienceTitle(viewDoc)` = the modal title).
5. `<ol>` copied with `- ` not `1.` → **by spec** (Behavior #14 (2): list items prefixed "- ").
6. `copyText` duplicates `copyPublicLink` → cleanup, Noticed.
7. Copy-title Button markup in both v-if branches → cleanup, not changed (the dd content differs per branch; merging needs restructuring the dl) → Noticed.
8. Bullets in a page-level pre-pass, not in shared `htmlToText` → **not changed**: changing `htmlToText` would change the JSON Resume export output, out of scope → Noticed.
9. `navigator.clipboard` mock not restored → **fixed**: descriptor saved, restored in `afterEach`.

Final run after fixes: `npm run test` → `Test Files  72 passed (72)` / `Tests  576 passed (576)`; `lint exit 0`; typecheck `68`, touched-file grep empty; build `✓ built in 4.37s`. Targeted spec `Tests  11 passed (11)`. Comment converted to `/** */` (2 sentences, per code-comments.md Style).

## Noticed, not done
- `copyPublicLink` (PageInformation) and the new `copyText` are the same 6 lines with different keys; could share a helper (and `information.linkCopied`/`copyLinkFailed` could reuse `common.copied`/`copyFailed`).
- Copy-title Button repeated in the career-break and job branches of the view `dl` (review #7).
- Shared `htmlToText` flattens lists without bullets and joins nested list items; the JSON Resume export has the same nested-list join (review #8).

## Seal gate
none — no outward-facing action (no commit/push). Debug Chrome launched locally for the live check.
## Dead ends
- Test helper restored the shared `breakEntry` right after mount; the view holds that same object, so a later `formLang` change recomputed against the restored (description-less) object → `Cannot call trigger on an empty DOMWrapper` (case c). Fixed: restore in `afterEach`.

## Live re-check after review fixes
Reload (HMR'd code), job "Frontend Developer (SAPUI5 / TypeScript)": title copy `Frontend Developer (SAPUI5 / TypeScript)`; description copy 8 lines — `Sản phẩm: SimpleMDG — …`, six `- …` bullets, `Stack: SAPUI5, …` — same shape as before the fix.
