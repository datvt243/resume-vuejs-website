# Analyst — api-error-feedback (backfill)

## Task (verbatim)
document the feature touched by: GitHub issue #530 "Error state blames the network for 5xx and leaks raw English server text" (branch fix/issue-530-error-state-blames). Body: server error shows panel "Không tải được dữ liệu · Kiểm tra kết nối mạng rồi thử lại" + toast "Internal Server Error"; offline correctly shows "Lỗi kết nối, vui lòng thử lại"; add button stays enabled while load failed. Fix: no error.response → network copy; 5xx → server copy; handleBase maps unknown error codes to an i18n fallback. Acceptance: a 500 never tells the user to check their network, and no untranslated backend text reaches a toast.

## Doc path
`doctrine/features/api-error-feedback.md` (new, Status: draft, Source: backfill from code) + INDEX row.

## Sources read
doctrine/features/INDEX.md, doctrine/MEMORY.md (test commands), doctrine/domains/PROJECT.md (grep: error/toast/i18n), src/services/base.ts, src/services/axios.ts, src/components/global/LoadingGate.vue, src/composables/useCandidate.ts, src/composables/useVisitStats.ts, src/pages/dashboard/PageCertificate.vue, src/pages/home/PageHome.vue (140-150), src/i18n/index.ts (error group), src/services/base.spec.ts (grep).

## Code map
- `src/services/base.ts:12-42` — handleBase: builds request, success:false → error path.
- `src/services/base.ts:66-119` — `_helper.error`: message = `error.message ?? message`, appends details, toasts raw text; token codes → logOut.
- `src/services/axios.ts:89-117` — `_axios` rejects with `err.response.data` (HTTP status dropped); no response → NETWORK_ERROR + `t('error.network')`.
- `src/services/axios.ts:24-33` — sends `Accept-Language` = UI locale.
- `src/components/global/LoadingGate.vue:47-51` — error panel, one copy `error.loadList` / `error.loadListDescription`.
- `src/composables/useCandidate.ts:43-65` — `getData`, `loadError = !loaded`.
- `src/composables/useVisitStats.ts:63-79` — same pattern for visit stats.
- `src/pages/home/PageHome.vue:142-146`, `src/pages/dashboard/PageVisits.vue:123` — duplicate the same panel copy outside LoadingGate.
- `src/pages/dashboard/PageCertificate.vue:105-107` — header Add button, no `loadError` guard (same on other list pages).
- `src/i18n/index.ts:117-121` (vi), `718-722` (en) — `error.network`, `loadList`, `loadListDescription`.
- `resume-nodejs-api/src/errors/AppError.ts:9-38` — ErrorCode enum (allow-list source).
- `src/pages/dashboard/PageVisits.vue:123` — Visits panel (rule 10).
- Tests: `src/services/base.spec.ts`, `axios.spec.ts`, `src/components/global/LoadingGate.spec.ts`, `src/composables/useCandidate.spec.ts`.

## Questions + answers
Round 1 (all answered by operator via coordinator, 2026-11-29):
1. Server-text vs i18n-fallback rule? — Allow-list by `error.code`: backend ErrorCode enum minus INTERNAL_SERVER_ERROR and SERVICE_UNAVAILABLE keep server text; those two, missing/unknown code, or empty message → `error.server`; NETWORK_ERROR keeps its own message. No HTTP-status plumbing.
2. Exact copy? — One key `error.server` for toast + panel. vi "Máy chủ đang gặp sự cố, vui lòng thử lại sau ít phút." en "The server is having trouble, please try again in a few minutes."
3. 4xx on a list load? — Server copy; only NETWORK_ERROR gets the network copy.
4. Add button after failed load? — Out of scope for #530, follow-up issue.
5. Home + Visits panels too? — Yes.

Pass 0 re-check against the answers:
- Read `resume-nodejs-api/src/errors/AppError.ts:9-38` (ErrorCode enum, 21 codes) at resume-nodejs-api `f35ad06`; allow-list = 19 codes written into Behavior 7.
- `resume-nodejs-api/src/utils/helper.ts:163-173` `formatReturn` always attaches an `error.code` (falls back to INTERNAL_SERVER_ERROR), so code-less bodies come only from proxies/legacy — consistent with answer 1, no conflict.
- Consequence noted (not a question): `src/services/base.spec.ts` code-less `LEGACY` / `Tạo thất bại` cases expect raw text and must be updated by the implementer.
- No answer contradicts a PROJECT.md invariant or a verified doc.

## Isolation proof
Spawned blank with only the issue text + anchor hints; no implementer reasoning or diff seen. Read code at HEAD `edb325b`; no code edited.

## Outcome
Round 1: needs_input. Round 2 (with answers): spec_ready.
