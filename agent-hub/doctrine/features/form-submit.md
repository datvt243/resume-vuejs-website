# Form submit: Enter key, always-enabled Save, focus first error (VeeForm)

- Status: verified — verified by evidence/verifier/2026-12-06/issue-528-form-submit-seal.md
- Source: feature request
- Issues: #528
- Anchors: `src/components/veevalidate/VeeForm.vue`, `src/pages/auth/PageLogin.vue`, `DESIGN.md` (§4.3)
- Last verified: 332900f

## Goal
Every model-driven form (`VeeForm`: login, register, forgot/reset password,
Information, Account settings, every dashboard create/edit modal) submits
like a real HTML form. Keyboard and password-manager users can press Enter
to sign in, and a user who clicks Save on an invalid form is told which
field blocks it instead of facing a dead, greyed-out button.

## Behavior
1. VeeForm's root `<form>` handles submit itself (`@submit.prevent`); its
   Save/submit button is `type="submit"`. Pressing Enter in a single-line
   field (text, email, password, number/currency, select) submits the form;
   the page never reloads and the URL does not change.
2. Enter inside a multi-line field (textarea, CKEditor) inserts a newline as
   today and does not submit.
3. The Save/submit button is enabled whenever no request is running — it is
   no longer disabled because the form is invalid. While a submit's request
   is running it is disabled and shows the spinner (`aria-busy="true"`), as
   today (DESIGN.md §4.3: "Save stays enabled until the request starts").
4. On submit (click or Enter), VeeForm validates every field first.
   - All valid → `submitFn(values)` is called, exactly once, as today
     (`resetAfterSave` and the spinner behave as today).
   - Any invalid → `submitFn` is NOT called; every invalid field shows its
     error message under it (DESIGN.md §5.5), and keyboard focus moves to the
     first invalid field in the order the fields appear on screen.
5. This also applies to a pristine form: submitting an untouched form whose
   required fields are empty shows the errors and calls nothing (today it
   calls `submitFn` because vee-validate's pristine `meta.valid` is `true`).
6. If the first invalid field is a localized field in the language not
   currently shown (VI | EN toggle), the form switches the toggle to that
   language first, then focuses the field.
7. A second submit (Enter or click) while a request is running does nothing
   (no second `submitFn` call).
8. Other buttons inside the form (Cancel, the VI | EN toggle, show-password
   eye, the page's `#cancel` / `#button` slot content, date-picker controls)
   never submit the form.
9. Login (`PageLogin.vue`) gets 1–4 through VeeForm with no page-specific
   code: typing email + password and pressing Enter in the password field
   signs in (same request, toast and redirect as `auth-login.md` #3–#5).

## Acceptance criteria
1. `npx vitest run src/components/veevalidate/VeeForm.spec.ts` passes, with
   tests that assert:
   a. the submit button has `type="submit"` and no `disabled` attribute on a
      pristine form with an empty required field, and also after that field
      was touched and cleared;
   b. `trigger('submit')` on the `<form>` with valid values calls `submitFn`
      once with the values;
   c. submitting a pristine form with an empty required field does NOT call
      `submitFn`, renders that field's error text, and
      `document.activeElement` is that field's input (mount with
      `attachTo: document.body`);
   d. with two invalid fields, focus goes to the first one in field order;
   e. with a localized model where the only invalid field is EN while VI is
      shown, submitting switches the toggle to EN (`aria-checked="true"` on
      `[data-lang="en"]`) and focuses that field;
   f. while `submitFn`'s promise is pending, a second submit does not call it again.
   The two existing tests that pin the old quirk ("NOT disabled on a
   pristine form" stays true; "pristine submit calls submitFn anyway" and
   "typing then clearing disables submit") are rewritten to the new behavior.
2. `npm run test`, `npm run lint`, `npm run build` all exit 0.
3. Live, `#/login` with a QA account (`qa.full@example.com`): type email and
   password, press Enter in the password field → `POST api/v1/auth/login`
   is sent once and the app lands on `#/dashboard/information`.
4. Live, `#/login` with both fields empty: click "Đăng nhập" → no request is
   sent, both fields show their error, the email input is focused.
5. Live, `#/dashboard/education` → "Thêm": click Save with required fields
   empty → no request, errors shown, focus on the first required field;
   the Save button was never disabled before the click.
6. Live, same modal: press Enter in a single-line field with all required
   fields filled → the record is saved once; Enter in a textarea/CKEditor
   adds a newline and saves nothing.
7. `grep -n 'disabled="!meta.valid' src/components/veevalidate/VeeForm.vue` → no output.

## Edge cases
- Invalid field hidden by `showIf` (condition-hidden) → still blocks submit
  (schema unchanged); focus goes to the first visible invalid field. Today's
  models make conditional fields optional via `.when`, so this should not
  happen; if no visible field is invalid, nothing is focused (known limit).
- First invalid field is a CKEditor → focus its editable area; a date picker
  → focus its input (`dp-input-<name>`); a checkbox → focus the checkbox.
- Date picker open + Enter → handled by the picker (select/close), must not
  also submit the form.
- Enter on the "Forgot password" link in the login `#button` slot → follows
  the link, does not submit.
- Server-side error after a valid submit (`setFieldError` from the page) →
  shown under the field as today; no auto-focus required (not in this issue).
- Modal forms: Enter submits the modal's own form only; the modal stays
  open/closes exactly as after a click on Save today.

## Out of scope
- Inline `role="alert"` wrong-password message on login (#529, own branch).
- Changing validation rules, error texts, or the dirty-guard / Cancel logic.
- Forms not built on VeeForm (none found with a validity-disabled Save:
  `grep -rn ':disabled' src/pages src/components` shows only download,
  pager and delete buttons).
- Focus on server-side (`setFieldError`) errors.

## Open questions
None blocking. Defaults taken from the issue text (operator can override):
- Enter submits every VeeForm, including dashboard modals, not only login —
  the issue asks for a real `<form>` with `type="submit"` for VeeForm in general.
- Behavior #6 (switch VI | EN to reach a hidden invalid field) — required to
  satisfy "focus the first invalid field and show its error"; a field on
  the hidden language tab cannot be focused otherwise.

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-12-06 | Created (spec) | #528 Enter submits, Save always enabled, focus first error | - |
