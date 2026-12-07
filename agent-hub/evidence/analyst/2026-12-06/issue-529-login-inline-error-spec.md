# Analyst spec — #529 login inline error

- Outcome: spec_ready
- Doc: `agent-hub/doctrine/features/auth-login.md` (extended: Behavior #16, 3 acceptance criteria, 2 edge cases, 2 out-of-scope lines, Changelog row; INDEX row issues += #528, #529). Doc status unchanged (verified); #16 marked draft until its node SEALs.

## Task (verbatim)
Login: show the wrong-password error inline, not only in a 4s toast
From the UX audit (2026-11-26), verified live.
**Current:** a wrong password (401 `INVALID_CREDENTIALS`) shows only the toast "Email hoặc mật khẩu không chính xác". It disappears after about 4s, and nothing changes on the form.
**Impact:** if the user looks away, there is no trace of why login failed.
**Fix:** add an inline `role="alert"` message above the submit button that stays until the next attempt. The toast can stay.
**Acceptance:** after a failed login, the reason stays visible next to the form.

## Sources read
`haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}`, `doctrine/domains/PROJECT.md` (Invariants), `doctrine/MEMORY.md` (test commands), `doctrine/features/{INDEX,auth-login,api-error-feedback}.md`, `src/pages/auth/PageLogin.vue`, `src/services/auth.ts`, `src/services/auth.spec.ts`, `src/components/veevalidate/VeeForm.vue`, `src/pages/auth/PageConfirmEmailChange.vue` (+ spec), `DESIGN.md` §5.5, §5.9, `src/i18n/index.ts` (`error.loginFailed`).

## Code map
- `src/services/auth.ts:15-20` — `apiErrorMessage`: the reason text (API `error.message`, else legacy `message`, else fallback).
- `src/services/auth.ts:22-75` — `handleLogin`; catch at 67-70 computes the toast message. The page needs this same string (return it, or a callback — implementer's choice).
- `src/pages/auth/PageLogin.vue:47-49` — `_handleLogin`, the hook where the page can clear the message (request starting) and set it (failure).
- `src/pages/auth/PageLogin.vue:52-67` — template; put the alert in VeeForm's default slot.
- `src/components/veevalidate/VeeForm.vue:150-172` — `onSubmit`: `submitFn` is called only after validation passes, so "next attempt" = next `submitFn` call.
- `src/components/veevalidate/VeeForm.vue:226-228` — default slot renders between the fields and the sticky button bar (= "above the submit button").
- `src/pages/auth/PageConfirmEmailChange.vue:68` — existing inline pattern: `<p class="text-sm text-danger" role="alert">`; its spec (`PageConfirmEmailChange.spec.ts:20,91`) shows how to mount + assert.
- `src/services/auth.spec.ts:11-34` — existing `handleLogin` error tests to extend.

## Decisions (from issue + code, not invented)
- Which failures show inline: every failure that toasts (the issue's acceptance says "after a failed login, the reason stays visible" — not only 401). Same text as the toast, so no new i18n key.
- "Until the next attempt" = until the next request starts (VeeForm only calls `submitFn` after validation passes). Typing does not clear it (issue: "stays until the next attempt").
- Placement/style: VeeForm default slot, `text-sm text-danger`, `role="alert"` (existing PageConfirmEmailChange pattern, DESIGN §5.5 danger color).

## Questions + answers
None blocking. Minor, decided by the issue wording and left visible in Edge cases: the inline text doesn't re-translate on a language switch (it is the API's localized text, same as the toast).

## Isolation proof
Blank-context spawn: got only the issue text, branch name and hub path from the caller; no implementer reasoning or diff (branch was clean at cc8f831). All anchors above grep/read-confirmed in this run.
