# Analyst spec — form-submit (#528)

## Task (verbatim)
Forms: Enter doesn't submit login; disabled Save gives no reason.
From the UX audit (2026-11-26), verified live.
**Current:** the login submit is `type="button"` and disabled until the form is valid. Pressing Enter in the password field does nothing. VeeForm modals also disable "Lưu" until valid, without saying which field blocks it.
**Impact:** users click a dead button and don't know why. Keyboard and password-manager users have to reach for the mouse on every login.
**Fix:** use a real `<form @submit.prevent>` with `type="submit"`. Keep the button enabled. On submit, validate, focus the first invalid field and show its error. DESIGN.md §4.3 already says "Save stays enabled until the request starts".
**Acceptance:** Enter submits login. Clicking Save on an invalid form focuses the first error instead of doing nothing.
(Out of scope per operator: #529 inline wrong-password alert.)

## Doc path
- New: `doctrine/features/form-submit.md` (draft) + INDEX row
- Updated: `doctrine/features/auth-login.md` Behavior #3 + Changelog row (Issues += #528)

## Sources read
doctrine/features/INDEX.md, auth-login.md, page-form-layout.md; doctrine/domains/PROJECT.md (grep), doctrine/MEMORY.md (test commands); DESIGN.md §4.3, §5.5; src/pages/auth/PageLogin.vue; src/components/veevalidate/VeeForm.vue, VeeForm.spec.ts, VeeFormGeneralInformationUpdate.vue (grep); part/Frm*.vue (grep for id/aria-invalid/buttons); src/components/global/Button.vue (renders type="button"); grep of `:disabled` across src/pages + src/components.

## Code map
- `src/components/veevalidate/VeeForm.vue:64-75` — `useForm` (exposes `validate`/`handleSubmit` not yet destructured)
- `src/components/veevalidate/VeeForm.vue:125-133` — VI|EN `formLang`, `langHasError` (needed for Behavior #6)
- `src/components/veevalidate/VeeForm.vue:145-164` — `onSubmit`: `if (!meta.value.valid) return` — pristine form passes (quirk)
- `src/components/veevalidate/VeeForm.vue:185` — root `<form class="form">`, no submit handler
- `src/components/veevalidate/VeeForm.vue:214` — submit button `type="button"`, `:disabled="!meta.valid || submitting"`, `@click="onSubmit"`
- `src/components/veevalidate/VeeForm.spec.ts:75-145` — tests pinning the old disabled/pristine behavior; must be rewritten
- `src/components/veevalidate/part/Frm{Input,Pwd,Select,TextArea,Currency,Date}.vue` — input `:id="props.name"`, `aria-invalid` when error → focus target
- `src/components/veevalidate/part/FrmDatePicker.vue:96` — input id is `dp-input-<name>` (label `for`)
- `src/components/veevalidate/part/FrmCkediter.vue:38-46` — no focusable id; focus the editor editable
- `src/components/veevalidate/part/FrmPwd.vue:67` — eye button already `type="button"`
- `src/pages/auth/PageLogin.vue:55-59` — VeeForm usage; no page change needed

## Findings
- VeeForm is the only form with a validity-disabled submit; one shared fix covers login, register, forgot/reset and all dashboard modals.
- Existing quirk (spec:119): pristine invalid form calls `submitFn`; new behavior validates first.
- Global `<Button>` renders `type="button"`, so slot Cancel buttons won't submit.

## Questions + answers
None blocking. Defaults recorded in the doc's Open questions: Enter applies to every VeeForm (issue's own fix wording); switch VI|EN to reach a hidden invalid localized field.

## Isolation proof
Blank-context spawn: got only the issue text + hub paths from /todo; no implementer reasoning or diff seen. Branch HEAD 332900f, working tree clean at start.
