# 2026-12-13 - issue-565-current-entry-enddate
- Worker: implementer · Version: 0.1.0
- Node: `issue-565-current-entry-enddate` on `haven/diagrams/dev-loop.prime-mermaid.md` (sealed_pending_verifier)
- Branch: `fix/issue-565-current-entry-enddate` (off `staging` @ 0691588 after fetch+pull, linked via `gh issue develop`)
- Task: #565 [QC][P1] Cannot save any "current" entry — endDate: null rejected (400) on Experience, Career break, Education, Project; regression from #445 — https://github.com/datvt243/resume-vuejs-website/issues/565

## Hub bytes before: 103078

## Feature doc: agent-hub/doctrine/features/cv-timeline-sections.md
## Feature doc changed: Behavior #2 "Dates are sent as timestamps (ms)" → "…except that the end date is left out when 'current' is checked (#565)"; Q5 answer "Bug: send null — #445" marked **Superseded (operator 2026-12-13, #565)**: leave `endDate` out; Changelog row added. Operator decision (AskUserQuestion, 2026-12-13): "Frontend: omit endDate (Recommended)" over "Backend: allow null" / "Both". The fix contradicted the doc's Q5 answer, so per pick_next 5b the operator was asked first.

## Prior fixes
- `ccf0efb` fix(timeline): send endDate null when current is checked (#445) — introduced the regression: `val.endDate = val.isCurrent ? null : +new Date(val.endDate)` in the 3 pages. Sealed on specs with a mocked `updateDoc` (asserted `endDate: null`), so the real API was never hit.
- Root cause confirmed by this node's own live output (below): `endDate: null` → 400 `"endDate" must be a number` on all 3 collections. API side: `resume-nodejs-api/src/config/joi.config.ts:76` `endDate = Joi.number().greater(Joi.ref('startDate'))`.

## Diff
| File | Why |
|---|---|
| `src/pages/dashboard/PageExperience.vue` (also covers career break — same collection, `careerBreakPayload` doesn't touch dates) | `isCurrent` → `delete val.endDate`, else timestamp; one-line why-comment |
| `src/pages/dashboard/PageEducation.vue` | same, `isCurrent` |
| `src/pages/dashboard/PageProject.vue` | same, `isWorking` |
| `src/pages/dashboard/Page{Experience,Education,Project}.spec.ts` | the #445 "sends endDate null" tests now assert `not.toHaveProperty('endDate')` + the flag still true |
| `agent-hub/doctrine/features/cv-timeline-sections.md` | Behavior #2, Q5, Changelog (operator answer above) |
| `agent-hub/doctrine/domains/PROJECT.md` | new Traps row: mocked page-save specs never meet the API validator → live-check request-shape changes with a QA account |
| `agent-hub/haven/diagrams/dev-loop.prime-mermaid.md` | node row |

The edited line in each page (the copy `{ ...values }` is what gets mutated, never the prop/doc):
```js
// API (joi endDate = number > startDate) rejects null — omit it; display reads isCurrent (#565)
if (val.isCurrent) delete val.endDate
else val.endDate = +new Date(val.endDate)
```

## Command
From repo root, copied from `doctrine/MEMORY.md`: `npm run test` · `npm run build` · `npm run lint` · `npm run typecheck`. Plus a live contract check (see below).

## Output
`npm run test`:
```
 Test Files  72 passed (72)
      Tests  580 passed (580)
```
`npm run build`: `✓ built in 4.36s` (only the pre-existing >500 kB chunk-size warning).
`npm run lint`: `> eslint src --ext .js,.ts,.vue` → `lint exit 0`.
`npm run typecheck`: `68` errors (`grep -c "error TS"`), `grep -E "Page(Experience|Education|Project)\.(vue|spec)"` → no lines. 68 ≤ baseline 75.

Live contract check against the **prod API** (`https://nodejs-resume-api-ts.onrender.com/api/v1/`), account `qa.empty@example.com` (QA account, never the owner's), Node script `<scratchpad>/contract565.mjs` (not in repo). Each collection: POST `create` with the OLD shape (`_id: null, endDate: null`), POST `create` with the NEW shape (`_id: null`, no `endDate`, flag true), PUT `update` on that new entry with no `endDate`, then DELETE. Output verbatim:
```
experience | endDate:null → 400 "endDate" must be a number | omitted create → 201  | omitted update → 200  | saved isCurrent/isWorking: true endDate: null
  cleanup 200
education | endDate:null → 400 "endDate" must be a number | omitted create → 201  | omitted update → 200  | saved isCurrent/isWorking: true endDate: null
  cleanup 200
project | endDate:null → 400 "endDate" must be a number | omitted create → 201  | omitted update → 200  | saved isCurrent/isWorking: true endDate: null
  cleanup 200
```
(First run sent create bodies without `_id` and got `400 "ID là bắt buộc"` on every POST — a script mistake, the app's `useDocument.updateDoc` always sends `_id: null` on create; fixed the script, output above is the second run. Nothing was created on the first run.)
The API stores `endDate: null` itself when it's omitted, so the stored shape is the same as #445 intended → CV preview / public CV / PDF read the same data as before (display uses `isCurrent`/`isWorking`: `ExperienceItem.vue:37`, `EducationItem.vue:35`, `ProjectItem.vue:48`, `CvResumeLayout.vue:103`).

## Acceptance
| Criterion | Evidence |
|---|---|
| Experience "currently working" → create saves (no 400) | live: experience omitted create → 201; spec `PageExperience.spec.ts` "omits endDate (API rejects null, #565)" passes |
| Editing an existing current entry saves (PUT) | live: omitted update → 200 for all 3 collections |
| Career break "currently on break" saves | same `experience/create` path + same `handleUpdate` line; `careerBreakPayload` doesn't touch dates (not run live separately) |
| Education "currently studying" saves | live 201/200; `PageEducation.spec.ts` passes |
| Project `isWorking` saves | live 201/200; `PageProject.spec.ts` passes |
| Unchecked "current" still sends a timestamp | unchanged `else` branch; existing PageProject spec (`isWorking: false`, line ~115) still passes in the 580 |
| LinkedIn / JSON Resume import path | `PageImportLinkedin.vue` `prefill()` replaces a `null` endDate with the model default, and `handleSaveEducation` sends `+new Date(val.endDate)` → always a number; not affected by this bug or this diff |
| "Present" display | unchanged code, reads the flag; the API still stores `endDate: null` (live output) → same data as before |
| Check so a mocked spec can't seal this again | specs assert the key is absent (not `null`); live contract output above; new Traps row in `PROJECT.md` requiring a live QA-account POST/PUT for request-shape changes |
| Matches `features/cv-timeline-sections.md` Behavior #2 (as updated per operator) | diff + doc row |
| Comments per `doctrine/standards/code-comments.md` | one-line why-comment per page (the API constraint), no what-comments, no `(#N)` ref (removed after first draft) |

## Review
`/code-review medium` done inline (diff is 3 identical 3-line changes + 3 spec edits): touched files read at the change site plus callers. `handleUpdate` mutates a spread copy (`{ ...values }`), so `delete` never touches the form doc or a prop. Duplicate flow sets `data._id = null` after, unaffected. `localizedFromForm` / `careerBreakPayload` don't re-add `endDate` (spec `not.toHaveProperty` proves it on the real call path). No correctness or security findings.

## Supersedes: none
(`issue-445-*` is already SEALED/archived; no other open row cites #565.)
## Still open: none

## Noticed, not done
- "current" unchecked with an empty end date → `+new Date('')` = `NaN` → JSON `null` → the same 400. Older than #445, not this issue's scope; the form model's validation probably catches it first (not checked).
- Backend could also accept `null` (`Joi.number().allow(null)`), which would make the API robust to other clients. The operator picked the frontend-only fix; it would need a `resume-nodejs-api` issue if wanted.
- `.github/workflows/ci.yml` still runs no live/contract check (by design, it would need credentials).

## Dead ends
- Contract script run 1: create bodies without `_id` → `400 "_id": "ID là bắt buộc"`. Ruled out as a product issue: the app always sends `_id: null` (`useDocument.ts:70-71`).
