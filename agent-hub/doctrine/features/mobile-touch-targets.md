# Mobile touch targets: list row actions and chip remove

- Status: verified — verified by evidence/verifier/2026-11-30/issue-532-mobile-touch-targets-seal.md
- Source: feature request
- Issues: #532
- Anchors: `src/components/global/ItemActions.vue`, `src/lib/button.lib.ts`, `src/components/global/ItemTemplate.vue`, `src/pages/dashboard/PageSkills.vue`, `src/components/PickedSkills.vue`, `src/components/GroupTags.vue`
- Last verified: 6ae90c7

## Goal
On a phone (375px) the row action buttons (view, edit, duplicate, delete) and
the "×" that removes a skill chip are too small and too close together, so
people mis-tap; an accidental duplicate creates a junk entry with no confirm.
DESIGN.md §8 asks for touch targets of at least 40px on mobile.

## Behavior
Code today (6ae90c7): `ItemActions` renders icon-only ghost `Button`s at
`h-8 w-8` (32px, not ~24px as the issue says) with `gap-1` (4px) from
`ItemTemplate`'s action slot; delete sits right after duplicate. Chip "×"
buttons (PageSkills, PickedSkills, GroupTags) are bare icons (~14x20px).
Application rows add 32px view-public-CV / download / open-job buttons.
Skills group rename/delete are `size="sm"` (28px), delete right after rename.

1. Below `sm` (viewport < 640px), each `ItemActions` button (view, edit,
   duplicate, delete) is a 40x40px button — on every page that uses it
   (Experience, Education, Project, Award, Certificate, Reference,
   Application, Profile). No "⋯" menu: every action stays one tap.
2. Below `sm`, the delete button is set apart by `ms-2` (8px) on top of the
   row's existing 4px gap, i.e. 12px between duplicate and delete.
3. Below `sm`, Application rows' extra buttons (view public CV, download
   PDF, open job link) are 40x40px.
4. Below `sm`, the Skills group header rename and delete buttons are
   40x40px, and delete is set apart from rename by `ms-2` (12px total).
5. Below `sm`, every chip/tag remove "×" has a hit area of at least
   40x40px: PageSkills skill chips (professional/personal), PickedSkills
   chips, GroupTags tags. Tapping the "×" never triggers the PageSkills
   name button (edit).
6. At `sm` and wider, everything above looks and sizes exactly as today
   (32px row buttons, 28px group buttons, `h-7` chips, current gaps).
7. Every control keeps its current color (DESIGN.md §5.3 `action`),
   `aria-label`, `title`, disabled state (`deleteDisabled`, download while
   `isDownloading`), and emitted event / handler; delete still confirms.
8. At 375px the affected pages have no horizontal page scroll and no
   control is clipped.

## Acceptance criteria
- `npm run build` and `npm run lint` exit 0; `npm run test` passes.
- At 375px (Playwright or CDP, QA account), on Experience, Education,
  Project, Award, Certificate, Reference, Application and Profile: every row
  action control (ItemActions buttons + Application's view/download/job-link
  buttons) has `getBoundingClientRect()` width >= 40 and height >= 40.
- At 375px, in each ItemActions row, `delete.left - duplicate.right` is
  12px (±1); on Skills, `groupDelete.left - groupRename.right` is 12px (±1).
- At 375px on Skills: group rename/delete rects >= 40x40; every chip/tag
  remove button (skill chips, picked-skill chips, group tags) rect >= 40x40;
  each skill chip's "×" rect and name-button rect are disjoint.
- At 1440px: ItemActions and Application row buttons measure 32x32, Skills
  group buttons 28x28, chips 28px tall, delete gap unchanged (4px) — no
  desktop change.
- At 375px, `document.documentElement.scrollWidth <= 375` on each page above.
- At 375px, tapping each action gives the same result as before (view opens
  detail, edit opens prefilled modal, duplicate opens duplicate modal, delete
  opens the confirm, chip "×" removes only that skill/tag).

## Edge cases
- Long item title at 375px → actions wrap to their own line (`flex-wrap` / `basis-48` already), never overflow.
- `deleteDisabled` (Project/Reference without `_id`) → delete stays disabled at 40px.
- Row without `viewable` (Award, Certificate, …) → 3 actions, same rules.
- Reference rows render ItemActions inside TableDefault `#control` → same 40px; table may scroll inside its own `overflow-x-auto` card, not the page.
- Skill chip with years ("· 3y") → "×" target still ≥ 40px, disjoint from the name button.
- Many chips at 375px → chips wrap; enlarged hit areas do not overlap neighbour chips' controls.

## Out of scope
- Desktop (`sm`+) layout or sizes.
- A "⋯" overflow menu (operator chose 40px buttons).
- Modal close, toast close, header menu, PageLanguages edit toggle and other controls not listed above.
- Adding a confirm to duplicate.

## Open questions
1. Row actions below `sm`: 40px buttons + gap, or "⋯" menu?
   **Answer (operator, 2026-11-30):** four 40x40px buttons, delete set apart by a gap. No menu.
2. Include PickedSkills "×", GroupTags "×", Application extra row buttons, Skills group rename/delete?
   **Answer:** include all four; Skills group delete also set apart from rename.
3. Gap before delete? **Answer:** `ms-2` (12px total).

## Changelog
| Date | Change | Why | Node |
|---|---|---|---|
| 2026-11-30 | Doc created (draft), 3 open questions | #532 | - |
| 2026-11-30 | Operator answered Q1-3; Behavior/criteria finalized (40px buttons, ms-2 delete gap, all four extra controls in scope) | #532 | - |
