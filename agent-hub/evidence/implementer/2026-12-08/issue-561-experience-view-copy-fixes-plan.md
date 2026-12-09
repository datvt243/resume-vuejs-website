# 2026-12-08 - issue-561-experience-view-copy-fixes
- Worker: implementer · Version: 0.1.0
- Node: `issue-561-experience-view-copy-fixes` on `haven/diagrams/dev-loop.prime-mermaid.md` (IN_PROGRESS)
- Branch: `fix/issue-561-experience-view-copy` (off `staging` @ 888cebb, linked via `gh issue develop`)
- Task: #561 Experience view copy buttons: title language/mismatch bugs and text-conversion edge cases — https://github.com/datvt243/resume-vuejs-website/issues/561

## Hub bytes before: 103629

## Feature doc: agent-hub/doctrine/features/cv-timeline-sections.md
## Feature doc changed: Behavior #8 "break type label + modal title stay in the UI language" → follow `formLang`; Behavior #14 title button "copies the modal title, 'Career break — <type>' in UI language" → "copies the text shown beside it (break type in `formLang`), hidden when the row shows no title"; #14 list format "- " flat → "1. " for ordered lists, nested items indented 2 spaces/level, `<style>`/`<script>` dropped; Changelog row added — operator (AskUserQuestion, 2026-12-08): break title = "Type only, view lang (Recommended)"; button color = "Keep neutral (Recommended)" (no `action` prop, doc's original choice stands); list format = "Numbers + indent (Recommended)".

## Prior fixes
- `e54a873` feat(experience): copy title and description from the Experience view — introduced the code #561 reviews (issue #559 node, sealed `evidence/verifier/2026-12-08/issue-559-experience-view-copy-seal.md`).
- `8c272b4` feat(export): JSON Resume export — `toJsonResume` is the other `htmlToText` caller.
- Command: `git log --oneline -n 5 -- src/pages/dashboard/PageExperience.vue src/utilities/jsonResume.ts`.

## Diff
| File | Why |
|---|---|
| `src/utilities/jsonResume.ts` | `htmlToText` rewritten as a DOM walk: always parses via `DOMParser` (decodes entities in tag-less input too; tag-less `\n` kept as line breaks), skips `script/style/template/noscript`, one line per block/`<br>`, optional `listMarkers` → `- ` / `N. ` (honours `<ol start>`), indent 2 spaces per nested list level |
| `src/pages/dashboard/PageExperience.vue` | new `viewTitleText` = exact text of the title row (position, or break type in `formLang`); copy-title button copies it, hidden when empty; single title row instead of two `<Button>` copies; break type + modal title (`experienceTitle(viewDoc, formLang)`) follow the view toggle; `viewDescriptionText = htmlToText(viewDescription, true)` (sanitized HTML) |
| `src/pages/dashboard/PageExperience.spec.ts` | replaced the "copies Career break — <type>" test with #561 cases (type only, follows toggle, matches text beside, modal title EN; no button on empty position / no break type); nested list now `- Lead\n  - Hiring`; added ordered+nested and style/script cases |
| `src/utilities/jsonResume.spec.ts` | `htmlToText` cases: `R&amp;D` tag-less, plain newlines, style/script dropped, `<ol start=3>` numbering + nesting with and without markers |
| `agent-hub/doctrine/features/cv-timeline-sections.md` | Behavior #8/#14 + Changelog, per operator answers above |
| `agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` | node row |

## Command
From repo root, copied from `doctrine/MEMORY.md`: `npm run test` · `npm run build` · `npm run lint` · `npm run typecheck`

## Output
Final run, after the review fixes:
`npm run test`:
```
 Test Files  72 passed (72)
      Tests  580 passed (580)
```
`npx vitest run src/pages/dashboard/PageExperience.spec.ts src/utilities/jsonResume.spec.ts`:
```
 ✓ src/utilities/jsonResume.spec.ts (15 tests) 21ms
 ✓ src/pages/dashboard/PageExperience.spec.ts (12 tests) 197ms
 Test Files  2 passed (2)
      Tests  27 passed (27)
```
`npm run build`: `✓ built in 4.22s` (only the pre-existing >500 kB chunk-size warning).
`npm run lint`: `lint_exit=0`.
`npm run typecheck` (final): `68` errors, `grep -E "PageExperience|jsonResume"` → no lines.
Earlier pass (before review fixes): test 579/579, build ✓ 4.18s, lint 0.
`npm run typecheck`: first run `69` errors, one in a touched file:
```
src/utilities/jsonResume.ts(66,42): error TS2488: Type 'HTMLCollection' must have a '[Symbol.iterator]()' method that returns an iterator.
```
Fixed (`[...list.children]` → `Array.from(list.children)`); re-run: `68` errors (`grep -c "error TS"`), `grep -E "PageExperience|jsonResume"` → no lines. 68 ≤ baseline 75.

Live check (Playwright over CDP :9888, reused the already-running Vite on :5173 — not started by me, left running; account `qa.full@example.com`, read-only clicks, UI language VI), `/#/dashboard/experience`, 5 entries viewed, each with view toggle VI then EN:
- Career break: `beside_vi: "Phát triển chuyên môn"`, `copyTitle_vi: "Phát triển chuyên môn"`, `modalTitle_vi: "Nghỉ việc tạm thời — Phát triển chuyên môn"`; `beside_en: "Professional development"`, `copyTitle_en: "Professional development"`, `modalTitle_en: "Career break — Professional development"`; `copyDesc_en: "Self-directed learning while job searching: …"`.
- Job: `beside_vi: "Frontend Developer (Vue.js / TypeScript)"`, `copyTitle_vi` identical; `copyDesc_vi: "Sản phẩm: AiHR — … .\n- Xây dựng thư viện c…"`.

## Acceptance
| Criterion | Evidence |
|---|---|
| Bug 1: career-break copied title follows the view's `formLang`, not UI locale | spec `#561 copies the career-break type shown beside the button, in the view language` (UI vi, toggle en → `Travel`); live: UI VI + toggle EN → `copyTitle_en: "Professional development"` |
| Bug 2: copy title = text beside it | same spec asserts the `dd` text contains `Travel` and the copy is `Travel`; live `beside_*` == `copyTitle_*` for all 5 entries |
| No copy of company next to empty Position | spec `#561 has no title button when the row shows no title` (position `''`, company `Acme` → no `[data-copy="copyTitle"]`) |
| Copied description drops `<style>`/`<script>` | PageExperience spec case `s` → `'Led team'`; jsonResume spec style/script case |
| `htmlToText` decodes entities in tag-less input | `htmlToText('R&amp;D team')` → `'R&D team'`; page case `e` (`R&D team`, now via sanitized HTML) still passes |
| Lists keep structure (ordered numbers, nested indent) | `'1. One\n2. Two\n  - Sub'`, `'- Lead\n  - Hiring'`, `<ol start="3">` → `3. A / 4. B`, `<ol start="0">` → `0. Zero`, `<li><p>Lead</p><p>Hiring</p></li>` → `- Lead\n  Hiring`, `<br>` continuation indented (`  - b1\n    more`) |
| No regression in `htmlToText` for export inputs (review) | `<pre>` keeps lines (`line1\nline2`), table cells split (`Role\nLead`), tag-less `Team <ten people` kept verbatim |
| JSON Resume export unchanged for normal HTML | existing `htmlToText` + `toJsonResume` specs unchanged and passing (no markers by default) |
| Cleanup: Copy title `<Button>` written once | diff: single `<dt>/<dd>` title row with one `<Button data-copy="copyTitle">` |
| Cleanup: `action` prop | operator chose "Keep neutral" — no `action`, doc #14 keeps its rationale |
| Tests / build / lint / typecheck | Output: 580/580 passed; built 4.22s; lint exit 0; typecheck 68 ≤ 75, none in touched files |
| comments per code-comments.md | added comments: JSDoc on exported `htmlToText` (public API, says behavior + param); `// tag-less text: keep its line breaks and any literal "<", only decode entities` (why); `// later lines of the same list item line up under its text` (why); `// the text beside the copy-title button, so …` (why); `// plain text for job-application forms` (purpose). Removed the stale JSDoc about reading unsanitized HTML. No issue refs in source |

## Supersedes: none
`grep -n "561" agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row. The `issue-559-experience-view-copy` row is already SEALED.

## Review
`/code-review medium` (forked agent, 9 findings):
1. `<pre>` newlines collapsed (regression vs old split-on-\n) — **fixed**: PRE emits one line per source line; spec `line1\nline2`.
2. `<li><p>…</p></li>` loses its marker (flush reset prefix on an empty line) — **fixed**: flush keeps prefix until a line is pushed, LI end clears it; spec `- Lead\n  Hiring\nAfter`.
3. Tag-less text with a stray `<` cut by the HTML tokenizer (old code returned it verbatim) — **fixed**: escape `<` before parsing tag-less input; spec `Team <ten people`. Sub-point (legacy entities like `&copy` without `;` now decode): false positive in practice — the old tagged path decoded them the same way via DOMParser.
4. TD/TH cells run together — **fixed**: TD/TH added to block tags; spec `Role\nLead`.
5. `<ol start="0">` → 1 — **fixed** (`Number.isFinite`); spec `0. Zero`. `reversed` → moved to `## Noticed, not done`.
6. `<br>` continuation in a list item unindented — **fixed**: continuation lines indented under the item text; spec `  - b1\n    more`.
7. Spec `finally` resets shared `formLang` to `'vi'` — **fixed**: restores the saved value.
8. `viewTitleText` repeats `CAREER_BREAK_TYPES[type]?.[lang]` — false positive: a one-key map lookup, a helper adds more code than it removes.
9. Sanitize then parse = two parses — false positive: one modal on a language toggle, negligible; using the sanitized HTML follows the issue's suggestion and keeps script/style removal at two layers.
Editor check: `src/components/ckeditor/CKEditor.vue:25` plugins `[Bold, Essentials, Italic, Paragraph, Undo, List, Heading]` — no table/code block from the editor, findings 1/4 only hit imported HTML.

## Noticed, not done
- Shared copy-to-clipboard helper (`copyText` in PageExperience vs `copyPublicLink` in PageInformation, and `common.copied`/`copyFailed` vs `information.linkCopied`/`copyLinkFailed`): skipped. It's optional in the issue, the link messages say "link" on purpose, and the duplication is about 8 lines.
- `htmlToText`: `<ol reversed>` numbers count up, not down (CKEditor here has no list-properties plugin).
- `.claude/CLAUDE.md` still says "The header VI | EN switch drives `i18n.global.locale`", but the header has no such switch (memory `ui-language-switch-location`). Not changed here.

## Dead ends
- `[...list.children]` failed typecheck with `TS2488` (HTMLCollection not iterable in the TS lib config), so I switched to `Array.from`.
- First live-check script waited for a URL without `/login`. Routes are hash-based (`…/login#/`), so it timed out even though the login succeeded. I switched to `#/dashboard/experience`.

## Seal gate: none
No commit, push or API write was made. The live check only clicked view and copy buttons on a QA account.
