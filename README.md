# dsh-sidebar-status

**Version 1.7.0** · [GitHub](https://github.com/SMSMy/dsh-sidebar-status) · npm: `dsh-sidebar-status`.
Formerly `dsh-sidebar-tint` (≤ 1.6.0) — see [Upgrading](#upgrading-from-dsh-sidebar-tint).

A compact sidebar control panel for **DeepSeek Harness**: workspace rows read as tinted pills, sessions sit quieter underneath, every session carries **one left edge** for its state, and the top of the sidebar gains a pin strip plus a small toolbar (hide empty folders · settings). Four ready-made themes, a 0–100% intensity slider, and JSON settings export/import — all CSS/JS, no dependencies, no network.

![Sidebar](assets/status-sidebar-ar.png)
![Settings panel](assets/status-panel-ar.png)

**Languages:** [English](README.md) · [简体中文](README.zh-CN.md) · [العربية](README.ar.md)

---

## Install

```bash
dsh plugin --profile desktop add dsh-sidebar-status
```

Restart the app (or reload the page in the web UI). The sheet and both scripts are re-read from `lib/` on every HTML request, so later edits need only a page reload.

## What it changes

| Element | Before | After |
|---|---|---|
| Workspace row | transparent | vertical tint + 1px inset ring (`classic`: `.09 → .05`, ring `.07`) |
| Workspace row hover | — | opens to `.13 → .08` |
| Workspace title | 400 · `rgb(249,250,251)` | **700** · theme foreground |
| Folder icon | grey | `#6fb7ff` (classic) |
| Session title | 14px | `rgba(249,250,251,.68)` · **13.5px** |
| Open session | white text | white 600 · blue coat `.20` + **3px** edge (wins by selector specificity (0,4,0), no `!important`) |
| Count badge | — | **22px** pill at row end: total + **waiting count** (amber) + **progress ring** when a `goal` exists |
| Session state | native dot | **one left edge**: blue 2px + light sheen 6s (running) · amber 3px breathing 2s (waiting) · green static (done) · dim green (>24h unread) |
| Nesting guide | — | 1px line at `left: 9px` via `::after` |
| Sidebar top | — | slim toolbar (hide-empty toggle + settings) and a sticky **pinned** strip |
| Customisation | CSS variables | **4 themes + intensity slider + JSON export/import** |

## Themes and intensity

`classic` (default translucent white glass) · `darker` (quieter, near-black) · `light` (light chip with dark title on the dark sidebar) · `muted` (desaturated slate). The intensity slider scales background/edge alphas **and** edge widths through `--dsh-st-i` (`rgba(... / calc(a * var(--dsh-st-i)))`, `calc(2px * var(--dsh-st-i))`). At 0% no tint or edges remain; typography stays (it is not "tinting"). Settings live in `localStorage` under `dsh-sidebar-status.settings.v1`.

## Badge: total, waiting, progress

- **Total** from `group.sessionCount` (the app's own number, archived excluded).
- **Waiting** (small amber number inside the badge) from **all** sessions of the workspace via `list.byId` + `workspaces[].sessionIds`, using `userQuestions.active` or `data-state="warning"` — so **collapsed folders** are counted too (a 1.6.0 limitation).
- **Progress ring** only when a session `goal` exists (`roundsStarted / maxGoalRounds`, or `phase === "complete"`). DSH has no generic "task progress" field; we never invent one.
- Clicking the badge toggles the folder (the click simply reaches the app's own row handler).

## Quick pin

A pin button appears on hover for folders and sessions. Pinned items get a sticky strip above the tree with a state dot and folder count. Clicking a folder chip opens it and flashes the row; clicking a session chip opens that session. Each chip has an × to unpin. This is **our own quick-access list** — it does not touch DSH's native pin (`rowState.pinnedSessionIds`) or reorder React's tree. In session rows the button shifts left automatically when another plugin already adds a star (`:has()`), and in *harmony* mode we skip our count badge if another plugin renders a count in the same row.

## Session state

Reads the app's `[data-state]` first, then React fiber (`running` / `completed` / `pendingInteraction`), then `byId` (`userQuestions.active`). Priority: selected (blue coat + 3px edge) → waiting → running → done → idle. "Done until opened" is mirrored in `sessionStorage` (key `dsh-st-done-v1`): survives reloads, clears on click/selection, never leaks to another tab. Age comes from `updatedAt`; older than 24h renders dim green (`dsh-st-done-stale`).

## Performance

One debounced (150ms) `MutationObserver` per layer, filtered to ignore our own mutations; a light poll (1.5s counts / 1.2s states) that pauses while the document is hidden; `byId` read once per tick; writes happen only on actual change. No layout shift: session rows stay 32px, edges/guides are inset shadows and pseudo-elements.

## Deliberately not done

No network, no page-side file reads, no permissions (`permissions.network = []`). No direction change (left edge is physical, not logical). No extra fixed row height. No red "error" state (the app never exposes one for sessions). No mutation of app state: no native pinning, no programmatic collapse, no reordering — interactions only forward clicks the user could make.

## How it works

One channel: `webserver/index-inject`. On every HTML request the entry reads `lib/sheet.css`, `lib/count.js`, `lib/status.js` **from disk** and pushes them with a splice-then-push guard, so a newer fiber wins and edits appear on reload without a rebuild or restart. Selectors use only the prefix-free part of hashed CSS-module names. Data comes from the `SessionTree` fiber: `list.byId`, `workspaces[].sessionIds`, `rowState.archivedSessionIds`, and the row-local `group.sessionCount`.

Debug hooks: `window.__DST_UI__` (`version`, `settings()`, `setSettings()`, `exportSettings()`, `importSettings()`, `refresh()`) and `window.__DST_STATUS__.get(sessionId)`.

## Upgrading from dsh-sidebar-tint

The package name changed in 1.7.0 and the profile must be updated, otherwise the bundle row cannot resolve at boot:

```bash
dsh plugin --profile desktop remove dsh-sidebar-tint
dsh plugin --profile desktop add dsh-sidebar-status
```

Or run the bundled migration (junction + `package.json` + `cordis.patch.yml`, with backups):

```bash
node scripts/migrate-install.mjs --profile desktop --dry-run
node scripts/migrate-install.mjs --profile desktop
```

Saved settings are keyed `dsh-sidebar-status.settings.v1` and are not migrated from the old key. The old name is kept in a compatibility comment at the top of `lib/sheet.css` for a fiber that is still loaded before a restart.

## Build

```bash
npm run build   # embeds src/sheet.css + src/count.js + src/status.js into lib/index.mjs
npm pack        # prepack runs the build
```

## License

MIT
