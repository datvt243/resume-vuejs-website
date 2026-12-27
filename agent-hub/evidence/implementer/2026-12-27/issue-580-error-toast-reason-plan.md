# 2026-12-27 - issue-580-error-toast-reason
- Worker: implementer · Version 0.1.0 · Node: `issue-580-error-toast-reason` (haven/diagrams/dev-loop.prime-mermaid.md)
- Task: #580 [QC][P2] Error toast drops the API's specific (already translated) reason. Keep the API detail message when it is localized; fall back only for English (raw Joi) fallbacks; add missing `field.*` keys (`field.email`).
- Status: sealed_pending_verifier

## Branch
`fix/issue-580-error-toast-reason` (off `staging` @ 2644d60, linked via `gh issue develop`)

## Hub bytes before
103549

## Feature doc
`doctrine/features/ux-polish-569.md` — Behavior #2 (validation-detail lines in the error toast).

## Feature doc changed
Behavior #2 contradicted the fix ("never from the server's `message`", operator answer Q4 2026-12-14). Asked the operator via /todo question "Toast rule" (2026-12-27); answer: **"Server msg unless raw (Recommended)"** — show the API's message as `- <message>` unless it starts with `"` (raw Joi English) or is empty; keep the field-label line otherwise; add `field.email`; update the doc. Doc edits: Behavior #2 rewritten (plus: only for user-facing codes, see Review), AC (#2) fixtures updated, Out-of-scope line updated, Changelog row 2026-12-27.

## Why the `"` test
Checked the API repo (`resume-nodejs-api` @ staging, `src/utils/valid.ts:43-53`): `translateJoiDetail` returns `detail.message` (Joi's raw English, always `"<label>" …` with the label in double quotes) only when `joiErrors[type]` is missing; every template in `src/locales/{vi,en}.ts` `joiErrors` starts with `{{label}}` or plain text, never a `"`.

## Prior fixes
- `git log --oneline -5 -- src/services/base.ts` → aedff82 (#569: field-label toasts — the rule revised here), e853017 (#530: never toast raw backend text — honored: detail text only under `USER_MESSAGE_CODES`), 45cb61b, 8163fda, da0a763.
- Notes read: `evidence/implementer/2026-12-14/issue-569-ux-polish-plan.md` (cause: raw English Joi in VI toast — still covered by the `"` fallback).

## Acceptance criteria (node)
1. A detail `{ field, message }` whose message is API-translated (`Email không đúng định dạng email`) toasts `- Email không đúng định dạng email`.
2. A raw-Joi message (`"email" must be a valid string`, `"endDate" must be a number`) still toasts the label line `- Email: giá trị không hợp lệ` / `- Ngày kết thúc: …`, never `must be`.
3. Empty message → label line; legacy `errors: { company: 'Công ty là bắt buộc' }` → `- Công ty là bắt buộc`.
4. Non-user-facing code (5xx) with details never shows the detail text.
5. `field.email` in both `vi` and `en`.
6. Matches `features/ux-polish-569.md` Behavior #2 (as revised); `npm run test`, `npm run lint`, `npm run build` green; `npm run typecheck` ≤ baseline 75, none in touched lines.

## Diff
| File | Why |
|---|---|
| `src/services/base.ts` | `userFacing` const (reused for first line); in the details loop: non-empty, non-`"` message under a user-facing code → `- <message>`, `continue`; else the existing label/generic line. Comment updated. |
| `src/i18n/index.ts` | `field.email: 'Email'` in vi + en |
| `src/services/base.spec.ts` | fixtures `Bắt buộc` → realistic `Công ty là bắt buộc` (2 expectations updated); new test `#580` covering AC 1–4 |
| `doctrine/features/ux-polish-569.md` | Behavior #2, AC #2, out of scope, changelog (operator-approved) |

## Command
`npm run test` · `npm run lint` · `npm run typecheck` · `npm run build` (doctrine/MEMORY.md, repo root)

## Output
```
 Test Files  76 passed (76)
      Tests  621 passed (621)
lint exit 0
✓ 1414 modules transformed.
✓ built in 3.84s
```
Typecheck: `npm run typecheck 2>&1 | grep -c "error TS"` → `67` (baseline 75). base.ts errors all at lines 39–110 (pre-existing `TS7006`/`TS2339`, untouched lines); `grep -E "base\.spec|i18n/index"` → no lines (one `TS2532` in the new spec line, `calls.at(-1)[0]`, fixed to `lastCall?.[0]`, re-run → 67, none). Single-file run after that fix: `npx vitest run src/services/base.spec.ts` → `Tests  19 passed (19)`.

## Round 2 (REOPEN 1: no `## Acceptance` table / comments row)
`npx vitest run src/services/base.spec.ts --reporter=verbose` (re-run 2026-12-27, no code change since round 1):
```
 ✓ src/services/base.spec.ts > handleBase > shows message + field errors from the legacy error body
 ✓ src/services/base.spec.ts > handleBase > shows message + field errors from the new error body
 ✓ src/services/base.spec.ts > handleBase > skips the toast only when onError claims the error
 ✓ src/services/base.spec.ts > handleBase > never echoes the raw Joi detail text: field label when known, generic line otherwise (#569)
 ✓ src/services/base.spec.ts > handleBase > shows the API-translated detail as is, falling back only for raw Joi text (#580)
      Tests  19 passed (19)
```
(the other 14 ✓ lines are unrelated handleBase cases, all ✓; none ×.)
`grep -n "email: 'Email'" src/i18n/index.ts` → `195:        email: 'Email',` (vi `field`, starts line 193) · `813:        email: 'Email',` (en `field`, starts line 810).

## Acceptance
| # | Criterion | Evidence |
|---|---|---|
| 1 | Translated detail shown as is | `#580` test ✓: `detail('email', 'Email không đúng định dạng email')` → toast `Dữ liệu không hợp lệ\n- Email không đúng định dạng email ` |
| 2 | Raw Joi → label line, never `must be` | `#580` test ✓: `"email" must be a valid string` → `- Email: giá trị không hợp lệ `; `#569` test ✓: `"endDate" must be a number` → contains `- Ngày kết thúc: giá trị không hợp lệ`, not `must be`; `"zzz" is not allowed` → `- Giá trị không hợp lệ ` |
| 3 | Empty → label line; legacy string → as is | `#580` test ✓: `detail('company', '')` → `- Công ty: giá trị không hợp lệ `; "legacy error body" ✓ + "new error body" ✓ → `Dữ liệu không hợp lệ\n- Công ty là bắt buộc ` |
| 4 | 5xx details never shown | `#580` test ✓: `INTERNAL_ERROR` with detail `Mongo E11000 dup key` → last toast does not contain `Mongo` |
| 5 | `field.email` vi + en | i18n grep above (lines 195, 813) |
| 6 | Doc Behavior #2 (revised) + gate | Behavior #2 text = rows 1–4. Full `npm run test` 621 passed, lint exit 0, build ✓ built in 3.84s, typecheck 67 ≤ 75 with none on touched lines (## Output) |
| — | Comments per code-comments.md | One comment changed, `src/services/base.ts` loop: `// \`{ field, message }\` or legacy \`{ <field>: message }\`; the API translates known Joi types, only its untranslated fallback is raw Joi text (\`"label" ...\`)` — `//` line, says why the `"` test exists, no `(#N)`. No other comments added in src (spec test names carry `(#580)` like the existing `(#569)` test name, not comments). |

## Review
Inline review of `base.ts` `_helper.error` + callers (all go through `handleBase`; callers with their own `onError` unchanged):
- Finding (correctness/security): first version showed detail text for any code → a 5xx with `details` would toast raw backend text, undoing e853017. Fixed: gated on `userFacing`; test asserts a `INTERNAL_ERROR` detail `Mongo E11000…` is not shown.
- Legacy plain-string entries (`errors: { company: '…' }`) take the string as message — intended (same as API-translated).

## Live check
Not done — the change is toast text only, covered by the spec against the real `handleBase` + i18n; a live repro needs a write on a QA account against the prod API.

## Supersedes: none
## Still open: none

## Noticed, not done
- API side: `joiErrors` lacks `number.base`, `object.unknown`, `string.uri`, `any.invalid`, `string.base` (raw English fallback → frontend label line); and when `fieldLabels.<key>` is missing the API puts the raw key in its message (e.g. `company là bắt buộc`). Both belong to resume-nodejs-api.

## Dead ends
none
