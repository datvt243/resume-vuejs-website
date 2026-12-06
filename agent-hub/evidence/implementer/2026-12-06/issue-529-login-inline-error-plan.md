# 2026-12-06 - issue-529-login-inline-error

- Worker: implementer · Version: 0.1.0
- Node: `issue-529-login-inline-error` on `haven/diagrams/dev-loop.prime-mermaid.md` (new row, IN_PROGRESS → sealed_pending_verifier)
- Branch: `feature/issue-529-login-show-the` (off `staging` @ `cc8f831`, which includes #528 / PR #551; linked to #529 via `gh issue develop`)
- Task (verbatim): GitHub issue #529 "Login: show the wrong-password error inline, not only in a 4s toast" — Fix: add an inline `role="alert"` message above the submit button that stays until the next attempt. The toast can stay. Acceptance: after a failed login, the reason stays visible next to the form.

## Hub bytes before: 103180

## Feature doc: doctrine/features/auth-login.md
Behavior #16 + 3 (#529) acceptance criteria added by the analyst (`evidence/analyst/2026-12-06/issue-529-login-inline-error-spec.md`). No open question; defaults: every toasted login failure shows inline, cleared when the next request starts, text not re-translated on a language switch. No contradiction with the doc.

## Diff
| File | Why |
|---|---|
| `src/services/auth.ts` | `handleLogin` catch: computes the message once, toasts it as before, and **returns** it (success path returns `undefined`). |
| `src/pages/auth/PageLogin.vue` | `loginError` ref in a plain `<script>` block (module scope — review finding 1, see below); `_handleLogin` clears it when the attempt starts (VeeForm only calls `submitFn` after validation passes = "next attempt sends a request"), then sets it to `handleLogin`'s return. `<p v-if="loginError" class="mb-3 text-sm text-danger" role="alert">` in VeeForm's default slot (between the fields and the button bar; same pattern as `PageConfirmEmailChange.vue`). `mb-3`: without it the text touched the button bar's top border (live: alertBottom 372 = barTop 372 → 372 / 384). No new i18n key (API text, else `error.loginFailed`, same as the toast). |
| `src/services/auth.spec.ts` | failed login returns the toasted reason; successful login returns `undefined`. |
| `src/pages/auth/PageLogin.spec.ts` (new) | mount with i18n plugin, `handleLogin` mocked: success → no alert; failure → alert text = reason and alert before `[data-submit]` in DOM order; second submit while pending → alert gone; failure resolving after the page remounted → shown by the new instance. Submit helper polls `vi.waitFor(handleLogin called)` (no fixed sleep). Shuffled run (`--sequence.shuffle`) passes. |
| `doctrine/features/auth-login.md`, `INDEX.md` | Analyst's pass-0 doc work. |
| `haven/diagrams/dev-loop.prime-mermaid.md` | Node row appended. |

## Command
`npm run test` · `npm run lint` · `npm run typecheck` · `npm run build` (repo root, from `doctrine/MEMORY.md`)

## Output (final run)
- test: ` Test Files  71 passed (71)` / `      Tests  554 passed (554)`; after the lint fix `npx vitest run src/pages/auth/PageLogin.spec.ts src/services/auth.spec.ts` → `Tests  17 passed (17)`
- lint: first final run `lint exit 1` — `PageLogin.spec.ts 37:21 error 'm' is defined but never used` → renamed to `_message` → `lint exit 0`
- typecheck: `68` total, baseline 75 → ≤ baseline. `PageLogin` hits: `0`. `src/services/auth.ts`: 14 hits (TS7006 untyped `values`/`props`, TS18046 `loginRes`/`res` unknown) — pre-existing: with the 3 touched src files stashed, typecheck = `68` total and `14` in `services/auth.ts` (same lines, shifted by the 3 added lines). None on the changed lines.
- build: `✓ built in 4.07s`

## Manual (npm run dev :5173, Claude-started; debug Chrome :9888, Claude-launched; Playwright; `qa.full@example.com` only, no data writes)
- Wrong password, Enter in password: `["POST /api/v1/auth/login"]` (one), stays on `#/login`; alert `Email hoặc mật khẩu không chính xác` at once; after 6s the alert still reads the same and the toast is gone (screenshot `scratchpad/login-529.png`, only the inline text left); `alertBeforeSubmit: true`; typing a new password → alert still there (`afterTyping: 1`).
- After `mb-3`: wrong password by click → alert, `alertBottom 372 / barTop 384`; then correct password + click → alert count `0` 150ms into the pending request; then `#/dashboard/information`.
- Review finding 1, live: candidate GET intercepted with a 500 (`Simulated candidate load failure`) after a correct password → `POST auth/login`, `GET candidate/qa.full…` (the layout swapped: `candidate/visits`, `profile/` fired), back on `#/login`, `refreshToken` cleared, alert reads `Simulated candidate load failure` on the remounted page.

## Acceptance
| Criterion (auth-login.md, #529) | Evidence |
|---|---|
| auth.spec: failed handleLogin hands back the toasted message; success none | 2 tests (return value) in `auth.spec.ts`, `17 passed` |
| PageLogin spec: alert text, before `[data-submit]`, cleared on pending resubmit, none without failure | `PageLogin.spec.ts` 4 tests |
| Live: wrong password → toast, and after > 4s the inline reason still shows | Manual (6s) |
| Behavior #16: typing does not clear; cleared when next request starts; toast unchanged | Manual `afterTyping: 1`, `duringNext 0`; toast call unchanged in diff |
| test/lint/build exit 0 | `554 passed`; `lint exit 0`; `✓ built in 4.07s` |
| Typecheck ≤ baseline, none new in changed files | 68 ≤ 75; auth.ts hits pre-existing (stash comparison) |
| Review findings handled | `## Review` |
| comments per code-comments.md | 2 new comments, WHY-only, no issue refs (`auth.ts` return reason, `PageLogin.vue` module scope) + 1 spec comment |

## Supersedes: none
`grep "#529\|issue-529" haven/diagrams/*.md` → 0 before this row.

## Review
`/code-review medium` (forked, uncommitted diff) → 8 findings:
1. Candidate load fails after login → the layout swap remounted PageLogin, the message went to the dead instance → real → **fixed** (module-scope `loginError`), unit test + live 500 interception.
2. Catch clears tokens but not the user set by `setUser` → pre-existing, not in this diff → Noticed.
3. Fallback `error.loginFailed` stays in the old language after a VI/EN switch → spec decision (doc Edge cases: text not re-translated, same as the toast) → not changed.
4. Toast + inline both announced → issue: "The toast can stay"; spec keeps it → not changed.
5. Not cleared on typing → issue: "stays until the next attempt"; spec Behavior #16 → not changed.
6. Implicit string-or-undefined return contract → documented by the `auth.ts` comment; typed result would need typing all of auth.ts (14 baseline errors) → Noticed.
7. Redundant `|| ''` → **fixed**.
8. Fixed 50ms sleep in the spec → **fixed** (`vi.waitFor` on the `handleLogin` call count).

## Noticed, not done
- Review 2: a failed candidate load after login leaves `user` in the store/localStorage with no tokens (pre-existing in `handleLogin`'s catch).
- Review 6: `handleLogin` return contract is untyped (auth.ts is untyped overall).
- Module-scope `loginError` (fix for review 1) also means a failed attempt's reason is still shown if the user goes to `#/register` and back without retrying — matches the doc's "until the next attempt", but differs from a fresh page.
- Register / forgot / reset pages still toast-only (doc Out of scope).

## Dead ends
- First PageLogin spec mount → `TypeError: _ctx.$t is not a function` → install `i18n` plugin (Footer.spec pattern).
- After moving `loginError` to module scope, `shows no alert before a failed attempt` failed (state leaked from the previous test) → replaced by an order-independent "successful attempt leaves no alert" test; shuffled run passes.
