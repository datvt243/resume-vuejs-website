# Analyst spec — #532 mobile touch targets

## Task (verbatim)
Mobile: row action buttons and skill-chip remove are below the 40px touch target.
From the UX audit (2026-11-26), verified at 375px.
Current: list rows (Experience, Education, Project…) show four colored icon buttons (view, edit, duplicate, delete) that are about 24px with tight gaps. Delete sits right next to duplicate. Skill chips put a "×" right next to the name, which opens edit. DESIGN.md §8 asks for touch targets of at least 40px on mobile.
Impact: mis-taps. Delete has a confirm, but an accidental duplicate creates a junk entry with no confirm.
Fix: below `sm`, either collapse the row actions into one "⋯" menu with 40px items, or give each button 40px and set delete apart after a gap. Also enlarge the chip "×" hit area.
Acceptance: every row action and chip remove target is at least 40px at 375px.

## Doc
`doctrine/features/mobile-touch-targets.md` (new, draft) + INDEX row. No existing doc covers ItemActions/chips as a feature.

## Sources read
haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}, doctrine/features/INDEX.md, doctrine/MEMORY.md, doctrine/domains/PROJECT.md (grep), DESIGN.md §4.4, §5.3, §8, §2.3 line 198; code below.

## Code map (HEAD 6ae90c7)
- `src/components/global/ItemActions.vue:22-56` — the 4 ghost icon Buttons (view optional, edit, duplicate, delete); no size prop → md.
- `src/lib/button.lib.ts:34-43` — sizes: md iconOnly = `h-8 w-8` (32px), lg = `h-10 w-10` (40px).
- `src/components/global/Button.vue:7-17,40` — `size` prop passed to buttonClass; extra classes fall through as attrs.
- `src/components/global/ItemTemplate.vue:45,57-58` — row `flex-wrap … sm:flex-nowrap`; action slot `ms-auto flex shrink-0 flex-wrap items-center gap-1`.
- ItemActions callers: `src/components/{experience/ExperienceItem.vue:53,education/EducationItem.vue:50,project/ProjectItem.vue:63}`, `src/pages/dashboard/PageReference.vue:104` (inside TableDefault `#control`, wrapper `flex gap-1`), `PageAward.vue:118`, `PageCertificate.vue:127`, `PageApplication.vue:188`, `PageProfile.vue:180`.
- `src/pages/dashboard/PageApplication.vue:87,165-187` — extra 32px row buttons (viewBtn, linkBtn) beside ItemActions.
- `src/pages/dashboard/PageSkills.vue:273-292` — skill chip: name button (edit) + bare "×" button, chip `h-7`; group rename/delete `size="sm"` at 265-266.
- `src/components/PickedSkills.vue:66-80` — picked-skill chip "×" (same pattern, no name button).
- `src/components/GroupTags.vue:64-74` — tag "×" button.
- `src/components/global/Dropdown.vue:79-100` — existing menu, no edge flip (relevant to option b).
- Specs stubbing ItemActions: `src/pages/dashboard/PageApplication.spec.ts:43,106`, `PageProfile.spec.ts:28` (emit-based, unaffected by size change).

## Findings
- Issue says buttons ~24px; code is 32px (h-8). Still below 40px. Chip "×" is icon-only, ~14x20px.

## Questions + answers (operator, 2026-11-30, relayed by coordinator)
1. Row actions below sm: 40px buttons + gap, or "⋯" menu? → (a) four 40x40px buttons, delete set apart by a gap, no menu.
2. Include (i) PickedSkills "×", (ii) GroupTags "×", (iii) Application extra row buttons, (iv) Skills group rename/delete? → all four; group delete also set apart from rename.
3. Gap before delete? → `ms-2` (12px total).
Doc updated: Behavior 1-8, Acceptance, Edge cases, Out of scope, Open questions answered, Changelog row. No question left open → spec_ready.

## Isolation proof
Blank-context analyst spawn: got only the issue text + code pointers from /todo; no implementer reasoning or diff exists. Read code read-only; wrote only this note, the feature doc and its INDEX row.
