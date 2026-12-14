# 2026-12-13 - issue-567-cv-preview-public
- Worker: implementer · Version: 0.1.0
- Node: `haven/diagrams/dev-loop.prime-mermaid.md` → `issue-567-cv-preview-public`
- Branch: `fix/issue-567-cv-preview-public` (off `staging` @ 516e155, linked via `gh issue develop`)
- Task: #567 [QC][P3] CV Preview & public CV: name renders as body text, description bullets missing, project link not clickable (full issue body passed by /todo).
- Status: sealed_pending_verifier

## Hub bytes before: 103603

## Feature doc: doctrine/features/public-resume.md, doctrine/features/cv-preview-export.md
Neither doc's Behavior says anything about name size, list markers, link rendering or heading level — the fix restores the pre-Tailwind look (issue's root cause) and contradicts no Behavior row. Doc not edited.

## Prior fixes
`git log --oneline -n 6 -- src/components/cv/CvResumeLayout.vue` → 8c272b4, 0100e3a, 60e7612, cb2153a, 859c644, 50e450d — none touch `.cv-name`, `.cv-item-desc` list styles or `.cv-item-link`. No implementer note cites these selectors. Cause (Tailwind preflight reset, no scoped rule) shown by the live before-values in the issue vs after-values below.

## Acceptance criteria (node)
1. `.cv-name` is larger and bolder than `.cv-position` in Classic, Modern and Compact (computed style).
2. `ul`/`ol` inside `.cv-item-desc` show markers (`disc`/`decimal`) with left padding.
3. Project `link` renders as `<a href target=_blank rel=noopener…>` for http(s) URLs; other schemes stay text (no `javascript:` href).
4. Public page `#/resume/:slug` has exactly one `<h1>` (the name); dashboard Preview keeps `h2` (it already has its own page h1, `PagePreview.vue:161 <Heading :level="1">`).
5. `npm run test`, `npm run build`, `npm run lint` green; `npm run typecheck` ≤ baseline 75 with none in touched files.
6. Comments per `doctrine/standards/code-comments.md`.

## Diff
| file | why |
|---|---|
| `src/components/cv/CvResumeLayout.vue` | new prop `nameTag` (default `h2`) → `<component :is="nameTag" class="cv-name">`; `isWebUrl` guard + `<a target=_blank rel="noopener noreferrer">` for project link; scoped CSS `.cv-name` 1.5rem/700, `.cv-theme-compact .cv-name` 1.3rem, `.cv-item-desc :deep(ul)` disc / `:deep(ol)` decimal + `padding-left:1.25rem`, link underline |
| `src/pages/public/PagePublicResume.vue` | passes `name-tag="h1"`; comment `h2` → `h1` |
| `src/components/cv/CvResumeLayout.spec.ts` | 2 tests: name tag default/override; http link vs `javascript:` link |

Callers of `CvResumeLayout`: `grep -rn "CvResumeLayout" src` → only `PagePreview.vue:197`, `PagePublicResume.vue:123` (+ `PagePreview.spec.ts:38` stub). Preview uses the default → unchanged tag.

## Command
`npm run test` · `npm run build` · `npm run lint` · `npm run typecheck` (from repo root, per doctrine/MEMORY.md)

## Output
- `npm run test`: ` Test Files  72 passed (72)` / `      Tests  582 passed (582)`
- `npm run build`: `✓ built in 4.12s`
- `npm run lint`: `> eslint src --ext .js,.ts,.vue` (no output after, exit 0); re-run after the comment edit: same
- `npm run typecheck | grep -c "error TS"` → `68`; `npm run typecheck | grep -E "CvResumeLayout|PagePublicResume"` → (no output)
- After the final comment edit: `npx vitest run src/components/cv/CvResumeLayout.spec.ts src/pages/public` → `Test Files  2 passed (2)` / `Tests  23 passed (23)`

## Live check (dev server http://localhost:5173, headless Chrome on :9888 via Playwright, anonymous `#/resume/qa-full-2zd2`)
Theme switched by swapping the `cv-theme-*` class on `.cv-preview`, `getComputedStyle`:
```
cv-theme-classic: nameTag H1, name 24px/700,   position 14px/600,   ul "disc pl=20px"
cv-theme-modern:  nameTag H1, name 25.6px/700, position 14px/600,   ul "disc pl=20px"
cv-theme-compact: nameTag H1, name 20.8px/700, position 13.6px/600, ul "disc pl=20px"
link: {href: "https://datvt243.github.io/", target: "_blank", rel: "noopener noreferrer"}
h1count: 1
```
`emulateMedia({media:'print'})` → `{ name: "24px/700", ul: "disc" }`.
Not done live: dashboard Preview (needs a QA login) and the EN switch — same component and scoped CSS; language only changes text, not the selectors. Preview's tag stays `h2` by default, covered by the spec test.

## Acceptance
| Criterion | Evidence |
|---|---|
| 1 name > position, all themes | Live: 24px/700 vs 14px/600; 25.6px/700 vs 14px/600; 20.8px/700 vs 13.6px/600 |
| 2 bullets | Live: `disc pl=20px` all 3 themes; print `disc`. `ol` rule in diff (`list-style: decimal`) — qa.full has no `ol`, not observed live |
| 3 project link | Spec `links http(s) project links in a new tab, keeps other schemes as text (#567)` in the 582 passed; live `href https://datvt243.github.io/, target _blank, rel noopener noreferrer` |
| 4 h1 on public only | Live `h1count: 1`, `nameTag H1`; spec `renders the name as h2 by default and as the given nameTag (#567)` |
| 5 checks green | Output section: 582 passed, built, lint exit 0, typecheck 68 ≤ 75, none in touched files |
| comments per code-comments.md | Two new comments state WHY (heading-level reason; scheme guard), CSS comment names the preflight trap; issue ref `(#567)` removed from the prop comment after checking the standard's "no issue refs" rule |

## Review
`/code-review` not run as a skill; inline pass over the full diff + both callers: no correctness findings. Checked: Modern override `.cv-theme-modern .cv-name` (higher specificity) still applies → 25.6px live; `rel` includes `noopener`; non-http links never get an `href`.

## Supersedes: none
`grep -n "567" haven/diagrams/dev-loop.prime-mermaid.md` → only this row.

## Noticed, not done
- Page-level i18n/EN visual pass on dashboard Preview not run live (login needed).

## Dead ends
- First Playwright navigate failed: `connect ECONNREFUSED 127.0.0.1:9888` (no debug browser) → started headless Chrome on :9888, killed afterwards. Vite (pid 71844) was already running, left alone.
