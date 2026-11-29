# 2026-11-29 - issue-526-share-qr-code

- Worker: implementer · Version: 0.1.0
- Node: `issue-526-share-qr-code` (`haven/diagrams/dev-loop.prime-mermaid.md`, IN_PROGRESS)
- Branch: `fix/issue-526-share-qr-code` (off `staging` @ `6cef411`, created via `gh issue develop 526`)
- Task: "#526 Share QR code never renders; \"Tải PNG\" downloads a blank image. Cause: in `src/components/QrCode.vue` the root has `v-if=\"value\"`; on mount the value is empty so there is no canvas; when the link arrives `watch(() => props.value, render)` runs before the DOM patch, `canvasRef` is null, `render()` returns and nothing triggers again. Fix: `watch(() => props.value, render, { flush: 'post' })`. Add a spec that mounts the component with an empty value, then sets one, and checks `QRCode.toCanvas` ran (`PageInformation.spec.ts` mocks the component away). Acceptance: the QR code is visible, and the PNG and SVG downloads contain it."

## Hub bytes before: 103251

## Feature doc: doctrine/features/personal-information.md
The fix restores Behavior #7 (share block shows a QR code of the link with PNG/SVG download `qr-code.png` / `qr-code.svg`). No contradiction; doc unchanged. Its acceptance row "`npx vitest run src/components/QrCode.spec.ts` passes" is covered below.

## Prior fixes
`git log --oneline -n 10 -- src/components/QrCode.vue` → `d313dca` (#266 i18n), `9040d95` (#218 design tokens), `876f9df` (#121 original). Note checked: `evidence/implementer/2026-09-18-issue-121-qr-code-public-link.md` (original component; its spec only mounted with a non-empty value, so the empty-then-set path was never exercised). The cause is shown by this node's own spec: it fails with the fix reverted (Output).

## Diff
1. `src/components/QrCode.vue:28-29` — `watch(() => props.value, render)` → `watch(() => props.value, render, { flush: 'post' })`, plus one `//` WHY line ("post-flush: the canvas only exists after v-if=\"value\" patches the DOM").
2. `src/components/QrCode.spec.ts` — new test "encodes once the value arrives after an empty mount (#526)": mount with `value: ''`, `setProps` a link, `flushPromises`; expects a canvas, `toCanvas` called once, with that canvas element and that link.
3. `haven/diagrams/dev-loop.prime-mermaid.md` — new row `issue-526-share-qr-code` IN_PROGRESS.

## Command (doctrine/MEMORY.md, repo root)
`npx vitest run src/components/QrCode.spec.ts` · `npm run test` · `npm run build` · `npm run lint` · `npm run typecheck`

## Output
```
# new spec with the fix reverted (git stash push src/components/QrCode.vue)
 ❯ src/components/QrCode.spec.ts:65:26
     65|         expect(toCanvas).toHaveBeenCalledTimes(1)
 Test Files  1 failed (1)
      Tests  1 failed | 4 passed (5)

# with the fix — npx vitest run src/components/QrCode.spec.ts
 Test Files  1 passed (1)
      Tests  5 passed (5)

# npm run test
 Test Files  70 passed (70)
      Tests  529 passed (529)

# npm run build
✓ built in 4.37s   (only the pre-existing chunk-size warning)

# npm run lint
> eslint src --ext .js,.ts,.vue
lint rc=0 (no errors printed)

# npm run typecheck
`grep -c "error TS"` → 74 (≤ baseline 75); `grep -i qrcode` → no lines (none in changed files)
```

## Live check
Vite `npm run dev` (started by me, stopped after) + Chrome debug port 9888 (own profile in scratchpad, closed after) + Playwright MCP, QA account `qa.full@example.com` (never the owner). Logged in, then navigated to `#/dashboard/information`:
- `.qr-code-block canvas`: **200×200** (the `size` prop; the bug left it at the default 300×150), **18313 dark pixels** in `getImageData` (bug: 0 painted pixels).
- Clicked "Tải PNG" / "Tải SVG" with `HTMLAnchorElement.prototype.click` hooked to capture the link (Playwright's `download` event didn't fire over the CDP connection):
  `[{"name":"qr-code.png","len":4894,"head":"data:image/png;base64,"},{"name":"qr-code.svg","len":2435,"paths":2,"head":"<svg xmlns=\"http://www.w3.org/2000/svg\" "}]`
  PNG = `toDataURL` of the painted canvas above; SVG contains QR `<path>` data.

## Acceptance
| # | Criterion | Evidence |
|---|---|---|
| 1 | `watch(() => props.value, render, { flush: 'post' })` in `QrCode.vue` | Diff row 1 |
| 2 | Spec: empty mount → set value → `QRCode.toCanvas` ran | New test; fails with fix reverted, passes with it (Output) |
| 3 | QR code visible on Thông tin cơ bản → Chia sẻ CV | Live check: 200×200 canvas, 18313 dark pixels |
| 4 | PNG and SVG downloads contain the QR | Live check: `qr-code.png` data URL of painted canvas (4894 chars), `qr-code.svg` 2435 chars with 2 `<path>` |
| 5 | Matches `features/personal-information.md` Behavior #7 | Live check (QR + `qr-code.png`/`qr-code.svg` names) |
| 6 | test/lint/build exit 0, typecheck ≤ baseline, none in changed files | Output |
| - | comments per code-comments.md | One `//` WHY line, no issue ref/history in the code comment |

## Supersedes: none
(`grep -n "526" haven/diagrams/dev-loop.prime-mermaid.md` → only this node's row.)

## Review (inline; same scope as `/code-review medium`: touched files in full + callers)
- Callers: `QrCode` is used only by `src/pages/dashboard/PageInformation.vue:320` (`<QrCode :value="publicLink" />`).
- No double render: `onMounted(render)` covers a non-empty initial value; the watcher fires only on change. Existing "re-encodes when value prop changes" test still expects exactly 2 calls and passes.
- Value → empty: `v-if` removes the canvas, post-flush `render()` returns early on `!props.value`. No error.
- `downloadPng`/`downloadSvg` unchanged; they read the now-painted canvas / call `toString`.
- No correctness/security findings.

## Noticed, not done
none

## Dead ends
none

## Seal gate
none — no commit/push/merge in this pass.
