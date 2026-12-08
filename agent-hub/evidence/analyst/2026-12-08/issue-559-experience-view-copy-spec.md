# Analyst spec — issue #559 Experience view copy buttons

## Task (verbatim)
"Experience view: add copy buttons for title and description. In the Experience view (eye button → view dialog/panel on PageExperience, `ItemActions` `viewable` emits `view`), add two copy buttons: one for the title, one for the description. Goal: let the user copy the content to paste elsewhere (e.g. a job application form) instead of selecting text manually. Original (vi): phần view experience, bổ sung 2 button copy cho title và desc."

## Doc path
`doctrine/features/cv-timeline-sections.md` — Behavior #14 (draft), AC/edge/out-of-scope rows tagged (#559), Q19–Q23, Changelog row. INDEX row: issue #559 added.

## Sources read
- haven/workers/analyst/{manifest.yaml,SOUL.md,recipes/spec_feature.md}
- doctrine/MEMORY.md (test commands), doctrine/domains/PROJECT.md (invariants/traps grep), doctrine/features/INDEX.md, cv-timeline-sections.md
- src/pages/dashboard/PageExperience.vue, src/pages/dashboard/PageInformation.vue, src/models/experience.model.ts, src/components/Modal.vue, src/components/global/Button.vue, src/i18n/index.ts (grep)

## Code map
- src/pages/dashboard/PageExperience.vue:124-146 — view modal state: viewDoc, viewDate, formLang, viewDescription (sanitized localized HTML), showModalViewDoc, editFromView
- src/pages/dashboard/PageExperience.vue:222-258 — View modal markup: title prop `viewDoc.position || experienceTitle(viewDoc)`, VI|EN radiogroup, dl rows, Description dd (v-html), footer Edit button
- src/pages/dashboard/PageInformation.vue:221-229 — copyPublicLink: navigator.clipboard.writeText + success/danger toast (pattern to reuse)
- src/pages/dashboard/PageInformation.vue:317 — copy Button (`fa-solid fa-copy`)
- src/models/experience.model.ts:35-39 — experienceTitle (company, or "Career break — <type>")
- src/components/Modal.vue:39,178 — title is a String prop rendered in h2; slots only default + footer (no header slot — matters for Q21 option a)
- src/components/global/Button.vue:17 — action values add|update|delete|clone|view (no copy)
- src/i18n/index.ts:413-415 / 1020-1022 — information.copyLink/linkCopied/copyLinkFailed (vi/en)
- src/pages/dashboard/PageExperience.spec.ts — existing spec to extend

## Questions + answers
Round 1: Q19–Q23 raised (needs_input).
Round 2 (operator via coordinator, 2026-12-08) — all recommended defaults: Q19 (a) position only / "Career break — <type>"; Q20 (a) plain text; Q21 (a) inline icon-only, neutral, title button on Position/break-type row; Q22 (a) hide when empty in both langs; Q23 toasts via copyPublicLink pattern, new common.copied / common.copyFailed vi+en. Behavior #14 + AC finalized. Status: spec_ready (doc stays draft until SEAL).

## Isolation proof
Fresh analyst subagent; got only the issue text + hub/repo files, no implementer reasoning or diff. HEAD 79fdf41.
