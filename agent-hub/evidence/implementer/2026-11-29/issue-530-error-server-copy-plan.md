# 2026-11-29 - issue-530-error-server-copy

- Worker: implementer · Version: 0.1.0
- Node: `issue-530-error-server-copy` on `haven/diagrams/dev-loop.prime-mermaid.md` (IN_PROGRESS → sealed_pending_verifier)
- Branch: `fix/issue-530-error-state-blames` (off `staging` @ `edb325b`, linked to #530 via `gh issue develop`)
- Task (verbatim): GitHub issue #530 "Error state blames the network for 5xx and leaks raw English server text" — Fix: error panel copy: no `error.response` → network copy; 5xx → server copy. `handleBase`: map unknown error codes to an i18n fallback instead of passing `message` through. Acceptance: a 500 never tells the user to check their network, and no untranslated backend text reaches a toast.

## Hub bytes before: 103428

## Feature doc: doctrine/features/api-error-feedback.md
(draft backfill by analyst, `evidence/analyst/2026-11-29/api-error-feedback-spec.md`; all 5 open questions answered by the operator 2026-11-29 → Behavior 7-11). Fix implements Behavior 7-11; no contradiction with the doc.

## Prior fixes
- `bc194e6` fix: show a retry error state when a list fails to load (#312) — added `loadError` + LoadingGate error panel (one copy). This node splits that copy.
- `8163fda` fix: show load and login errors with their reason; `da0a763` API error standard on the client (#252) — added the `error.message ?? message` read this node gates.
- Notes: `git log --oneline -n 6 -- src/services/base.ts src/components/global/LoadingGate.vue`; `grep -rlF -- 'services/base.ts' evidence/implementer | sort | tail -3` → 459/401/423 notes (unrelated: refresh token / project type / status). `#530` in archive: 0 hits.

## Diff
| File | Why |
|---|---|
| `src/services/base.ts` | `USER_MESSAGE_CODES` allow-list (backend `ErrorCode` minus `INTERNAL_SERVER_ERROR`/`SERVICE_UNAVAILABLE`, + client `NETWORK_ERROR`, token codes via `...TOKEN_ERROR_CODES`); toast message = server text only for an allow-listed code with a non-empty message, else `t('error.server')` (rule 7). `handleBase` now resolves to the failure body (undefined on success; `''` body → `{ success: false }`). New `loadErrorKind(err)` → `'network'` (code `NETWORK_ERROR`) / `'server'`, `loadErrorDescription(kind)` → panel copy (rule 9). |
| `src/i18n/index.ts` | `error.server` in vi + en, exact rule-8 strings. |
| `src/composables/useCandidate.ts`, `useVisitStats.ts`, `useVisits.ts`, `src/pages/dashboard/PageVisits.vue` | `loadError` / `visitsLoadError` / `tableError` = `false` or `loadErrorKind(failure)` instead of `true` (still truthy, so `v-if`/`:disabled` callers unchanged). |
| `src/components/global/LoadingGate.vue` | `error` prop `[Boolean, String]`; description `loadErrorDescription(props.error)`. |
| `src/pages/home/PageHome.vue`, `src/pages/dashboard/PageVisits.vue` | stats panels use `loadErrorDescription(...)` (rule 10). |
| `src/services/base.spec.ts` | rule-7 cases (500, 503, code-less, unknown code, known code + empty message, non-JSON, empty body → `error.server`; `NETWORK_ERROR` keeps its text; VALIDATION_ERROR keeps `Dữ liệu không hợp lệ\n- Bắt buộc `); return-value contract; legacy fixture given `errorCode: 'VALIDATION_ERROR'` and the 2xx success:false case a `CONFLICT` code (code-less → `error.server` is now covered by its own case — doc Edge cases says these must be updated). |
| `src/components/global/LoadingGate.spec.ts` | `'network'` → `error.loadListDescription`; `'server'` / `true` → `error.server`. |
| `src/composables/useCandidate.spec.ts`, `useVisitStats.spec.ts`, `useVisits.spec.ts`, `src/pages/dashboard/PageVisits.spec.ts` | base mock spreads `importOriginal()` (needs real `loadErrorKind`); flags assert `'network'`/`'server'` instead of `true`. |
Coverage claim "no caller used handleBase's return value before": `grep -rnE "(=|return|then\().{0,12}handleBase\(" src | grep -v "\.spec\." | grep -v "const failure = await handleBase"` → no output.
Coverage claim "these 4 are every load-error source": `grep -rn "visitsLoadError\|tableError\|loadError" src --include="*.ts" --include="*.vue" | grep -v "\.spec\."` → only useCandidate/useVisitStats/useVisits/PageVisits set it (+ list pages / PageHome read it).

## Command
`npm run test` · `npm run lint` · `npm run typecheck` · `npm run build` (repo root, from `doctrine/MEMORY.md`)

## Output
- test (final run, after review fixes):
```
 Test Files  70 passed (70)
      Tests  541 passed (541)
```
  (one `Error: Not implemented: navigation (except hash changes)` jsdom line is pre-existing: same count `1` with `src` stashed to base — `git stash push -q -- src && npx vitest run | grep -c "Not implemented: navigation"` → `1`)
- lint: `lint exit=0`
- typecheck: `74` errors total (`grep -c "error TS"`), baseline 75 → ≤ baseline. Errors in touched files: per-file counts identical to base (`diff before.txt after.txt` → `per-file counts identical`; `17 src/services/base.ts`, `1 src/composables/useVisitStats.ts` both pre-existing — TS7006 on old untyped `handleBase` params, TS2352 at useVisitStats.ts:73 existing cast). Base also measures 74 → the 75 baseline is stale by one (not edited here).
- build: `✓ built in 3.84s`

## Manual (npm run dev, :5173, Claude-started, stopped after; debug Chrome on 9888 with a scratch profile; QA account `qa.full@example.com`, read-only)
Playwright `page.route` on `GET /api/v1/certificate/`:
- 500 `{ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal Server Error' } }` at `#/dashboard/certificate`:
  `{"panel":"Không tải được dữ liệu\n\nMáy chủ đang gặp sự cố, vui lòng thử lại sau ít phút.\n\nThử lại","hasNetworkCopy":false,"hasRawEnglish":false,"toastHasServer":2,"toastHasNetwork":false}` (2 = panel + toast)
- aborted `internetdisconnected` (no response):
  `{"panel":"Không tải được dữ liệu\n\nKiểm tra kết nối mạng rồi thử lại.\n\nThử lại","hasNetworkCopy":true,"hasRawEnglish":false,"toastHasServer":0,"toastHasNetwork":true}`
- Home `#/`, `candidate/visits/stats` → 503 `SERVICE_UNAVAILABLE`: `{"panel":"Không tải được dữ liệu\n\nMáy chủ đang gặp sự cố, vui lòng thử lại sau ít phút.\n\nThử lại","raw":false,"network":false}`
- Console: only the browser's own "Failed to load resource" lines for the three mocked requests.
Screenshots: scratchpad `530-500.png`, `530-offline.png` (session-local, not committed).

## Acceptance
| Criterion | Evidence |
|---|---|
| `npm run test` passes with rule 7-10 specs | `Tests  541 passed (541)`; base.spec `toasts error.server for %s` (7 cases), `keeps the network message…`, VALIDATION_ERROR legacy/new `Dữ liệu không hợp lệ\n- Bắt buộc `; LoadingGate.spec `describes a %s failure with %s` (3 cases); useCandidate.spec network→`'network'`, 500→`'server'` |
| `error.server` in vi + en, exact strings | i18n diff: vi `'Máy chủ đang gặp sự cố, vui lòng thử lại sau ít phút.'`, en `'The server is having trouble, please try again in a few minutes.'` |
| Manual mocked 500 on /dashboard/certificate: server copy in panel + toast, no network copy, no "Internal Server Error" | Manual s500 result above |
| Manual offline: toast "Lỗi kết nối, vui lòng thử lại", panel "Kiểm tra kết nối mạng rồi thử lại." | Manual sOffline result above |
| Home / Visits panels get the split (rule 10) | Home 503 manual result; PageVisits uses `loadErrorDescription(loadError)` (diff), PageVisits.spec green |
| `npm run lint` and `npm run build` pass | `lint exit=0`, `✓ built in 3.84s` |
| Typecheck ≤ baseline, none new in changed files | `74` ≤ 75; per-file counts identical to base |
| matches `features/api-error-feedback.md` Behavior 7-11 | rule 7 → `_helper.error` message line; 8 → i18n; 9 → `loadErrorKind`/`loadErrorDescription`; 10 → LoadingGate + PageHome + PageVisits; 11 → no `_axios` change |
| comments per code-comments.md | New comments are WHY-only (`raw 5xx / unknown-code text is untranslated backend detail…`, `an empty proxy body ('') must still read as a failure`) + JSDoc on exports; issue refs removed (`git diff -U0 -- src \| grep -n "530"` → only an index hash line) |

## Supersedes: none
(`grep -n "#530" haven/diagrams/dev-loop.prime-mermaid.md | grep -v issue-530-error-server-copy | wc -l` → `0`)

## Review
`/code-review medium` on the working diff, 9 findings:
1. Code-less legacy body / known code with empty message → `error.server` — **false positive vs spec**: operator-chosen rule 7 + doc Edge cases ("code-less → `error.server`"); code-less case is tested explicitly.
2. `No refresh token` Error after logout → NETWORK_ERROR → network copy — pre-existing `_axios` mapping; user is already logged out/redirected → `## Noticed, not done`.
3. 90 s timeout (cold start) labelled network — rule 9 says no response = network copy (operator answer 3) → `## Noticed, not done`.
4. `.catch` also catches a throwing success callback → `error.server` toast — pre-existing control flow (previously toasted the raw TypeError text); `loaded` stays the source of truth → `## Noticed, not done`.
5. `''` body makes the failure falsy, breaking the new return contract — **fixed** (`failure = err || { success: false }`, spec asserts truthy).
6. Allow-list duplicates `TOKEN_ERROR_CODES` / drift — duplication **fixed** (`...TOKEN_ERROR_CODES`); allow-list itself is the operator's choice (answer 1), drift noted in doc Edge cases.
7. Policy belongs in `_axios` — false positive: operator chose code-based rule in `handleBase` (answers 1, 11).
8. Error card duplicated in PageHome/PageVisits vs LoadingGate — pre-existing → `## Noticed, not done`.
9. LoadingGate imports services/base (axios/router chain) for a string helper — layering cleanup → `## Noticed, not done`.

## Noticed, not done
- Follow-up issue needed (operator answer 4): header Add button stays enabled after a failed list load.
- `_axios` maps any response-less rejection (incl. post-logout `No refresh token`, ECONNABORTED timeout) to NETWORK_ERROR.
- Error card markup duplicated in `PageHome.vue` / `PageVisits.vue`; could render `<LoadingGate>`'s error branch.
- `loadErrorDescription` could live in `src/lib/` so `LoadingGate` doesn't import `services/base`.
- `doctrine/MEMORY.md` Typecheck baseline says 75; staging measures 74.

## Dead ends: none

## Seal gate: none (no commit/push/merge; the only network calls were read-only GETs/login against the prod API with the QA account — mocked failures never reached the API)
