# API error feedback (error toast + load-failure panel)

- Status: draft
- Source: backfill from code
- Issues: #530
- Anchors: `src/services/base.ts`, `src/services/axios.ts`, `src/components/global/LoadingGate.vue`, `src/composables/useCandidate.ts`, `src/composables/useVisitStats.ts`, `src/pages/home/PageHome.vue`, `src/pages/dashboard/PageVisits.vue`, `src/i18n/index.ts`, `resume-nodejs-api/src/errors/AppError.ts` (ErrorCode enum, other repo)
- Last verified: edb325b

## Goal
When an API call fails, the user sees why in their own UI language: a toast
for the failed action, and for a failed list load an error panel with a
retry instead of a misleading "no data" empty state.

## Behavior
(1-6 = what the code does today at `edb325b`; 7-11 = #530 target, operator answers 2026-11-29.)
1. Every API call except auth goes through `handleBase`; when the request
   fails, or answers 2xx with `success: false`, it shows a red toast (unless
   the caller's `onError` returns true, or no `toast`/`toastError` was given).
2. The toast is the message (rule 7 decides which) followed by one
   `- <message>` line per entry of `error.details` / `errors` (unchanged by #530).
   Requests send `Accept-Language: <UI locale>` so the API localizes its messages.
3. When the request never got a response (offline, DNS, timeout), `_axios`
   substitutes `{ error: { code: 'NETWORK_ERROR', message: t('error.network') } }`,
   so the toast reads "Lỗi kết nối, vui lòng thử lại" / "Connection error, please try again".
4. When the error code is one of `NO_TOKEN`, `INVALID_TOKEN`, `TOKEN_EXPIRED`,
   `TOKEN_REVOKED`, the user is also logged out (after `axios.ts` already
   tried one refresh on 401).
5. List pages using `useCandidate` (Award, Certificate, Reference, Education,
   Experience, Project, Profile, Application, Languages) set `loadError` when
   the list GET failed; the list load is silent on success but toasts on failure.
   The Home and Visits stats panels do the same through `useVisitStats.loadError`.
6. While a request is in flight `LoadingGate` shows a skeleton; after a failed
   load it shows an error panel titled "Không tải được dữ liệu" / "Could not
   load data" with a Retry button that re-runs the GET.
7. Toast message rule (#530). The error code is `error.code ?? errorCode`.
   - Code `NETWORK_ERROR` → its own message (`error.network`, already i18n).
   - Code in the backend `ErrorCode` enum (`resume-nodejs-api/src/errors/AppError.ts`)
     other than `INTERNAL_SERVER_ERROR` and `SERVICE_UNAVAILABLE` — i.e.
     `BAD_REQUEST`, `VALIDATION_ERROR`, `NOT_FOUND`, `ROUTE_NOT_FOUND`,
     `CONFLICT`, `MALFORMED_JSON`, `PAYLOAD_TOO_LARGE`, `FILE_INVALID_TYPE`,
     `RATE_LIMITED`, `UNAUTHORIZED`, `INVALID_TOKEN`, `TOKEN_EXPIRED`,
     `TOKEN_REVOKED`, `NO_TOKEN`, `INVALID_CREDENTIALS`, `EMAIL_EXISTS`,
     `FORBIDDEN`, `INSUFFICIENT_PERMISSIONS`, `CSRF_TOKEN_INVALID` → the
     server's own message.
   - Otherwise → `t('error.server')`: code `INTERNAL_SERVER_ERROR` or
     `SERVICE_UNAVAILABLE`, a missing code, a code not in that list, or an
     empty message (e.g. a non-JSON 502 body).
8. New i18n key `error.server`, shared by toast and panel —
   vi: "Máy chủ đang gặp sự cố, vui lòng thử lại sau ít phút."
   en: "The server is having trouble, please try again in a few minutes."
9. Error panel description (#530): failure code `NETWORK_ERROR` (no response)
   → "Kiểm tra kết nối mạng rồi thử lại." / "Check your connection and try
   again." (`error.loadListDescription`); any other failure, including 4xx and
   5xx → `error.server`.
10. Rule 9 applies to all three panels: `LoadingGate` (list pages), the Home
    visit-stats panel (`PageHome.vue`) and the Visits page panel (`PageVisits.vue`).
11. The HTTP status is not used; the rules key off the error body's code only
    (no status plumbing through `_axios`).

## Acceptance criteria
- `npm run test` passes, with specs covering rules 7-10:
  - `base.spec.ts`: `{ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal Server Error' } }`
    → toast message is exactly `t('error.server')`; same for `SERVICE_UNAVAILABLE`,
    for a code-less body, for an unknown code, and for a non-object/empty body.
  - `base.spec.ts`: a `VALIDATION_ERROR` body with message `Dữ liệu không hợp lệ`
    and details `[{ message: 'Bắt buộc' }]` still toasts exactly `Dữ liệu không hợp lệ\n- Bắt buộc `.
  - `base.spec.ts`: `NETWORK_ERROR` toasts `t('error.network')`.
  - `LoadingGate.spec.ts` (and the Home/Visits panels): network failure → description
    `t('error.loadListDescription')`; server/4xx failure → `t('error.server')`, never
    the network text.
- `src/i18n/index.ts` has `error.server` in both `vi` and `en` with the exact
  strings in rule 8.
- Manual: mocked 500 `{ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal Server Error' } }`
  on the certificate list GET at `/dashboard/certificate` → panel reads
  "Máy chủ đang gặp sự cố, vui lòng thử lại sau ít phút.", toast reads the same,
  no "Kiểm tra kết nối mạng" and no "Internal Server Error" anywhere on screen.
- Manual: offline on `/dashboard/certificate` → toast "Lỗi kết nối, vui lòng
  thử lại", panel "Kiểm tra kết nối mạng rồi thử lại.".
- `npm run lint` and `npm run build` pass.

## Edge cases
- 2xx with `success: false` → treated as an error (toast + `loadError`); no
  code → `error.server` toast.
- Legacy code-less bodies (`{ message, errors }`, `errorCode`-only bodies still
  read via `errorCodeOf`): code-less → `error.server`; `errorCode: 'INVALID_TOKEN'`
  → allow-listed. Current backend `formatReturn` always attaches an
  `error.code`, so code-less bodies only come from proxies/legacy paths.
  Existing `base.spec.ts` cases using a code-less `LEGACY` body / `Tạo thất bại`
  expect the raw message and must be updated to the new rule.
- 5xx whose body is not JSON (HTML/plain text from Render/proxy): `_axios`
  rejects with that body; no code, empty message → `error.server`.
- 4xx with an allow-listed code on a list load → toast shows the server
  message, panel shows `error.server` (not the network copy).
- Cached list (field already in the candidate store) → no GET, no error state.
- A future backend code not in the rule-7 list → `error.server` until the
  allow-list is updated.

## Out of scope
- Auth pages (`services/auth.ts` handles its own errors).
- Field-level form errors shown by callers via `onError`.
- Success toasts (they still pass the server `message` through).
- The header Add button staying enabled after a failed load — follow-up issue.
- Passing the HTTP status through `_axios`.

## Open questions
1. Server text vs fallback rule? — Answered 2026-11-29: allow-list by
   `error.code` (rule 7).
2. Exact copy? — Answered: one key `error.server` (rule 8).
3. 4xx on a list load? — Answered: server copy; only `NETWORK_ERROR` gets the
   network copy (rule 9).
4. Add button after a failed load? — Answered: out of scope, follow-up issue.
5. Home and Visits panels too? — Answered: yes (rule 10).

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-11-29 | Backfilled from code | #530 fix lands here, no doc existed | - |
| 2026-11-29 | Behavior 7-11 + acceptance for #530 from operator answers | #530 | - |
