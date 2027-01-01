# 2026-12-29 - issue-585-cv-rich-text-bullets
- Worker: implementer · Version: 0.1.0 · Node: `issue-585-cv-rich-text-bullets` (haven/diagrams/dev-loop.prime-mermaid.md)
- Branch: `fix/issue-585-cv-rich-text-bullets` (off `staging` @ 74987d8, linked via `gh issue develop`)
- Task: "#585 [QC][P3] CV: no bullets in Introduction and Career goal — Where: src/components/cv/CvResumeLayout.vue:328 — list styles only on .cv-item-desc. .cv-introduction (:129) and .cv-paragraph (:150) are also CKEditor v-html and still lose markers/indent to Tailwind preflight (Preview + public CV). Fix: one rich-text class on all v-html blocks (reuse .post-content rules from tailwind.css:1044-1068, trimmed for the dense CV)."
- Status: sealed_pending_verifier

## Hub bytes before: 103573

## Feature doc: doctrine/features/public-resume.md
Behavior #5: CV renders through shared `CvResumeLayout`, introduction + sections, rich text sanitized. Fix restores rich-text rendering (list markers) — no contradiction, doc not edited.

## Prior fixes
- `376b079` fix(cv): "bold name, description bullets…" — added `ul/ol` list rules for `.cv-item-desc` only; introduction/career goal were missed. Lead confirmed by this node's own failing spec on old code (below).
- `evidence/implementer/2026-12-13/issue-567-cv-preview-public-plan.md` — same file, cites `cv-item-desc`; not opened further (lead only).

## Diff
| File | Why |
|---|---|
| `src/components/cv/CvResumeLayout.vue` | Added class `cv-rich` to all 7 `v-html` divs (`.cv-introduction`, `.cv-paragraph`, 5× `.cv-item-desc`); renamed the two list rules `.cv-item-desc :deep(ul/ol)` → `.cv-rich :deep(ul/ol)` (disc/decimal + `padding-left: 1.25rem`, kept trimmed for the dense CV rather than copying `.post-content`'s 1rem li margins). +9/-9 |
| `src/components/cv/CvResumeLayout.spec.ts` | New test: every `.cv-rich` element is one of the 7 rich-text blocks (asserted by first class, sorted) |

Coverage claim "these are all v-html blocks": `grep -c 'v-html' src/components/cv/CvResumeLayout.vue` → `7`; `grep -c 'cv-rich"' …` → `7`.

## Command
```
npx vitest run src/components/cv/CvResumeLayout.spec.ts   (with old .vue stashed, then with fix)
npm run test
npm run lint
npm run build
npm run typecheck
```

## Output
Old `.vue` (only `CvResumeLayout.vue` stashed, new spec kept):
```
   × CvResumeLayout > gives every rich-text block the list-styling class (#585) 10ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/components/cv/CvResumeLayout.spec.ts > CvResumeLayout > gives every rich-text block the list-styling class (#585)
      Tests  1 failed | 14 passed (15)
```
With fix:
```
      Tests  15 passed (15)
```
Full suite / lint / build / typecheck:
```
 Test Files  76 passed (76)
      Tests  627 passed (627)
lint exit 0
✓ built in 3.90s
67            (count of "error TS" lines; none in CvResumeLayout — grep 'CvResumeLayout' on typecheck output: empty)
```
Live check (running Vite at localhost:5173 from this repo, own CDP window on the port-9888 debug browser, public route `#/resume/qa.full@example.com` — QA account, read only; injected `<ul><li>u</li></ul><ol><li>o</li></ol>` into each block and read `getComputedStyle`):
```
{".cv-introduction":{"cls":"cv-introduction cv-rich","ul":"disc 20px","ol":"decimal 20px"},".cv-paragraph":"missing",".cv-item-desc":{"cls":"cv-item-desc cv-rich","ul":"disc 20px","ol":"decimal 20px"}}
```
`.cv-paragraph` missing = qa.full has no career goal on its public CV; it carries the same `cv-rich` class (spec above) so the same selector applies.

## Acceptance
| Criterion | Evidence |
|---|---|
| Spec fails on old code, passes with fix | `Tests  1 failed \| 14 passed (15)` → `Tests  15 passed (15)` |
| Introduction shows list markers/indent (Preview + public share one component) | live: `.cv-introduction` ul `disc 20px`, ol `decimal 20px` |
| Career goal + item descriptions get the same class | spec asserts the 7 classes incl. `cv-paragraph`; live `.cv-item-desc` `disc 20px` |
| `npm run test` green | `Tests  627 passed (627)` |
| lint 0 | `lint exit 0` |
| build | `✓ built in 3.90s` |
| typecheck ≤ baseline 75, none in changed files | `67`, empty grep for CvResumeLayout |
| matches `features/public-resume.md` Behavior #5 | rich text still sanitized (`sanitizeHtml` untouched), rendering restored |
| comments per code-comments.md | no comment added/changed; existing why-comment "Tailwind preflight strips list markers from the CKEditor HTML" kept above the renamed rules. Test name `(#585)` follows the file's existing `(#567)` test-name convention (not a code comment) |

## Supersedes: none
`grep '#585' haven/diagrams/dev-loop.prime-mermaid.md` → only this node.

## Review
Inline review (diff is a class add + 2 selector renames): callers — `CvResumeLayout` used by dashboard Preview and `PagePublicResume`; both get the fix. No other stylesheet references these classes: `grep -rn 'cv-item-desc\|cv-introduction\|cv-paragraph\|cv-rich' src | grep -v 'src/components/cv/CvResumeLayout\.'` → only 6 hits in `src/pages/public/PagePublicResume.spec.ts` (`wrapper.find('.cv-introduction')` text asserts — still pass, class kept), no CSS. Theme overrides (`.cv-theme-modern .cv-introduction { margin: 0 }`) don't touch lists. No findings.

## Noticed, not done
- Nested lists use `disc` at every level (no `square` like `.post-content`) — not in issue scope.

## Dead ends
- First old-code run stashed both files (spec too) → `Tests 14 passed (14)`, meaningless; re-ran stashing only the `.vue`.

## Seal gate: none (no outward-facing action; read-only GET on prod API via QA account)
