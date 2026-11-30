# dsh-sidebar-tint

Make the DeepSeek Harness sidebar readable: **workspace (folder) rows** become a soft tinted pill with a bold title, a colored folder icon and a **circular session-count badge pinned to the end of the row**, while **session rows** sit quieter and slightly smaller underneath. Session status is **one left edge, in the same position for every state** — blue with a slow light sheen while the agent runs, a breathing amber edge while it waits for you, static green once a run finished and you have not opened it, nothing while idle — so the column of edges reads in one vertical scan. The folder's badge and icon rise to the loudest state among its visible sessions, and a 1px hairline ties the sessions to their folder.

Measurement behind it (live `getComputedStyle`, DSH `0.2.0-rc.2`): the stock sidebar gives both row types the *exact same* color — `rgb(249,250,251)`, `14px`, `400` — the only difference being 2px of row height and the folder icon. That reads as one flat wall of text.

![State board — the four session states, real app metrics, placeholder titles](assets/state-board-en.png)


**Languages:** [English](README.md) · [简体中文](README.zh-CN.md) · [العربية](README.ar.md)

---

## Install

```bash
dsh plugin --profile <profile> add dsh-sidebar-tint
```

Desktop profile:

```bash
dsh plugin --profile desktop add dsh-sidebar-tint
```

Then **restart the app** (or reload the page on the web profile). No settings, no options.

> **Verify it landed:** view the page source and search for `dsh-sidebar-tint` in `<head>` (or `curl` the GUI URL printed by DSH and pipe it to `findstr dsh-sidebar-tint`). The sheet is pushed into the server-rendered head, so there is no flash of unstyled sidebar. The count script appears as a `<script>` containing `dsh-st-count`, and **every** folder row — open *or* collapsed — shows a circular count badge at its far end.

## What it changes

| Target | Before | After |
|---|---|---|
| Workspace row background | transparent | vertical gradient `rgba(255,255,255,.09 → .05)` + 1px inner ring `.07` |
| Workspace row on hover | *(no change)* | gradient brightens to `.13 → .08` |
| Workspace title | 400 · `rgb(249,250,251)` | **700** · `#ffffff` |
| Folder icon | grey | `#6fb7ff` |
| Spacing | — | `8px` above every workspace row |
| Session title | `rgb(249,250,251)` · 14px | `rgba(249,250,251,.68)` · **13.5px** |
| Session title on hover | *(no change)* | `.95`, with a 120 ms color transition |
| Selected session | white text | white **600** · **blue-tinted pill** (`rgba(111,183,255,.20)`) · `3px` accent edge in `#6fb7ff` |
| Session-count badge | — | **circular** badge pinned to the **end of every folder row** — `22px` circle (`border-radius:999px`), `11px` text, white 78% on white 8%, `tabular-nums`; shown whenever the folder has sessions (n>0) and **also on collapsed folders** |
| Session status — agent running | *(native spinner only)* | **one 2px blue left edge** (`rgba(111,183,255,.9)`) plus a **light sheen crossing the row every `6s`** — one `::before` strip **55%** of the row wide, gradient peak `rgba(111,183,255,.26)`, `translateX(-120%) → 220%`, `skewX(-12deg)`, painted **behind** the text; `overflow:hidden` on running rows only; row height unchanged |
| Session status — waiting for you | *(native warning dot + label)* | the **same edge in amber, breathing**: `animation: dsh-st-breathe 2s ease-in-out infinite` swings `rgba(255,180,84,.98) ↔ .28` with an inner glow (`inset 12px 0 16px -14px`) that fades with it; the title turns `#ffd7a3`; covers `ask_user_question`, approval and plan-review waits, and it applies **even on the open/selected row** |
| Session status — finished, unopened | *(native "Completed" dot)* | **static 3px green left edge** (`rgba(74,222,128,.92)`) until you open the session — no animation; the old **two-sided** green is gone, and opening the row returns it to normal (or to the blue selected pill) |
| Session status — idle | *(no status element)* | **nothing** — no edge, no motion |
| Folder aggregate (badge + icon) | *(no state information)* | the status script sets `data-dsh-agg="wait"` / `"live"` on the folder row from its **visible** child sessions (wait beats live): badge background `rgba(255,180,84,.18)` with `#ffc06e` text and folder icon `#ffb454` when something waits, background `rgba(111,183,255,.16)` with `#9ecbff` text when something runs; a **collapsed** folder has no child rows to aggregate and stays neutral |
| Nesting guide | — | a **1px** vertical hairline `rgba(255,255,255,.055)` at `left: 9px` on session rows, drawn with `::after` — no extra DOM node, no padding change, row height untouched |
| Long folder names | *(nothing reserved)* | the title takes the flexible space and **ellipsizes** (`min-width:0` + `text-overflow:ellipsis`); the badge is `flex:0 0 auto` — it never shrinks, wraps or gets pushed out |

**Why a tinted shell and not solid accent:** measured contrast puts white text on solid `#6fb7ff` at **2.12** — unreadable. The 20% blue shell gives white text **14.2** while still standing **1.37×** off the page background, so the open conversation reads as "you are here" at a glance without costing legibility.

### What it deliberately does **not** do

- **No direction change** — the chrome stays LTR; nothing is mirrored.
- **No width or height change to the rows themselves** — row height stays **32px** (measured in DSH `0.2.2-rc.5`). The badge now lives *inside* the row (22px + the row's 6px gap), so the title box is 28px narrower and long titles ellipsize instead of overflowing. The `8px` top margin above every workspace row is a deliberate, documented exception: it spaces folders apart *between* rows without touching row size.
- **No network, no page-side file access, no permissions** (`dshhub.permissions.network = []`). The sheet, the count script **and the status script** are read from the plugin's own `lib/` directory on the host, once per HTML request. The count number comes from data already inside the page: the app's own workspace state (React fiber `group.sessionCount`) with a DOM fallback. The status comes from the app's own native status dot (`[data-state]`) with a fiber fallback (`node.running` / `node.runningSubagentCount` / `node.completed` / `node.pendingInteraction`) — an in-memory read in the same document, no request, no external host, no telemetry.
- **No `letter-spacing` on Arabic.** A live test at 2px proved `letter-spacing` does **not** break Arabic glyph joining, but it does space the word out for no benefit — so the value stays at zero rather than being "fixed" per script. The page ships as `lang="en"` with no per-title language attribute, so a `:lang(ar)` rule would not match anything anyway.

## How it works

One official channel: `webserver/index-inject`. On **every HTML request** the entry:

1. re-reads `lib/sheet.css`, `lib/count.js` **and** `lib/status.js` from disk (siblings of `lib/index.mjs`), falling back to a build-embedded copy if the read fails *or* the mark is missing,
2. **splice-then-push**: removes every table row carrying the `dsh-sidebar-tint` mark, then pushes its own `{ kind: 'style', text }` — so the newest fiber always wins, even when a stale fiber from an older load is still attached,
3. does the same for the session-count script as `{ kind: 'script', placement: 'body', text }` with its own mark (`dsh-st-count`),
4. does the same for the status script (`dsh-st-status`) that toggles the state classes on session rows — every marker (edge, sheen, pulse) is pure CSS on the row itself, no DOM is injected into a session row — and sets `data-dsh-agg` on folder rows so the badge and folder icon carry the loudest state of that folder's visible children.

```js
root.on('webserver/index-inject', (table) => {
  spliceMarked(table, 'style', STYLE_MARK)
  table.push({ kind: 'style', text: liveText(SHEET_PATH, STYLE_MARK, FALLBACK_CSS) })
  spliceMarked(table, 'script', COUNT_MARK)
  table.push({ kind: 'script', placement: 'body', text: liveText(COUNT_PATH, COUNT_MARK, COUNT_SCRIPT) })
  spliceMarked(table, 'script', STATUS_MARK)
  table.push({ kind: 'script', placement: 'body', text: liveText(STATUS_PATH, STATUS_MARK, STATUS_SCRIPT) })
})
```

Because all three files are re-read per request, **editing `lib/sheet.css`, `lib/count.js` or `lib/status.js` + reloading the page applies the change with no rebuild and no app restart** (verified live in the browser).

The sidebar's classes are build-hashed (`<hash>_<name>` — DSH `0.2.2-rc.5` prefixes rows with `wnFoaW_`), so every selector matches the **stable name segment only** — no hash is pinned anywhere:

| What | Selector |
|---|---|
| Workspace row | `[class*="_projectRow"]` |
| Session row | `[class*="_sessionRow"]` |
| Row title (both) | `[class*="_title"]` |
| Folder icon | `[class*="_folder"]` |
| Open session | `[class*="_selected"]` — written twice in one compound selector for `(0,4,0)` |
| Folder text box (**column**) | `[class*="_projectText"]` |
| Count badge (own element) | `.dsh-st-count` |
| Session status source (native) | `[class*="slot"] [data-state]` |
| Status class on the row (own) | `.dsh-st-live` · `.dsh-st-wait` · `.dsh-st-done` |
| Running sheen | `[class*="_sessionRow"].dsh-st-live::before` |
| Nesting guide | `[class*="_sessionRow"]::after` |
| Folder aggregate | `[class*="_projectRow"][data-dsh-agg="wait"]` · `[data-dsh-agg="live"]` |

The scripts match two container classes by the same substring form: `[class*="groupSection"]` (the per-folder container holding the row plus its sessions — used by both scripts) and `[class*="sessionOverflowButton"]` (`Show N more sessions`, count script only).

All of these live in one place: the **«PREFIX-FREE SELECTORS»** block at the top of `src/sheet.css`. Nothing in that block, and nothing in the two scripts, pins a build hash, so a rebuild that merely re-hashes the classes changes nothing.

**Why no prefix — measured, not assumed.** The CSS-module hash changes on every build: DSH `0.2.0-rc.2` used `hIlkoa_` rows and `_9lTDKa_` containers, `0.2.2-rc.5` uses `wnFoaW_` and `GAkraW_`. A pinned prefix matches **zero** elements after such an upgrade, and the whole sheet dies **silently** — it is still injected, it just styles nothing, with no error and no warning. Matching the name segment only is why the same sheet now works on `0.2.2-rc.5` and `0.2.3-alpha.2` alike. The leading underscore in `_projectRow` is deliberate: it stops the selector matching an unrelated class that merely contains the word.

**Counting sources, in priority order (measured live, 2026-10-16):**

1. **The app's own state** — `group.sessionCount` read from the row's React fiber props (read-only, in-memory, no request). Measured **identical** to *(visible session rows + the `Show N more sessions` number)* on **10/10** expanded folders (e.g. `5 visible + “Show 23 more” = 28`), and it is the **only** source for collapsed folders, whose sessions are never rendered at all (17 collapsed rows, 16 of them with a count).
2. **Container DOM count** — `sessionRow` rows inside the folder's own `groupSection`, plus the overflow button's number.
3. **Flat-order fallback** — sessions follow their folder row in the flat tree order (the original 1.1.0 method), used only if the group containers ever disappear.

If all three are unavailable for a collapsed folder, **no badge is shown** — a partial count is never presented as complete. Live snapshot of this sidebar (2026-10-17, 1.5.0): **27 workspaces · 91 sessions in total · 27 badges** (the 1.4.0 snapshot was 27 workspaces · 95 sessions · 26 badges; the app's own data changed, and the badge sum equals the sum of `group.sessionCount`). Every workspace currently visible has at least one session, so every folder row shows a badge.

**Badge size:** it keeps the same **22px circle** for one- and two-digit counts (measured live: `1` and `99` ⇒ 22px); at **100+ sessions** (three digits) the element widens into a **capsule** — same 22px height, ~26.3px wide (measured: `100` ⇒ 26.33px) — a deliberate behaviour so the count is never abbreviated.

⚠ **Measured trap:** `_projectText` is a **`flex-direction: column`** box. A badge appended to it lands on a *second line* in the middle of the row (that was the 1.1.0 defect). The badge is therefore appended to the row itself (`_projectRow` — a flex row with `gap:6px`, `padding:0 8px`, `flex-wrap:nowrap`).

**If the plugin stops working after a DSH upgrade**, the class **names** most likely changed — a hash change alone cannot break anything any more. The status and count scripts log one `console.warn` when the rows they already saw disappear. Open DevTools, search the sidebar for `projectRow` / `sessionRow`, then update the stable segment in the «PREFIX-FREE SELECTORS» block of `src/sheet.css` (and in `src/count.js` / `src/status.js` if a container name moved). Rebuild, or edit the same three files under `lib/` and just reload the page — they are re-read per request.

## Session status (1.6.0)

The app already exposes its own status **inside each session row**. The status script reads that native signal first and never invents a state. Every state now paints **the same left edge in the same position**; colour and motion alone carry the meaning:

| App's native signal (in the row) | Meaning | Our marker |
|---|---|---|
| `data-state="ongoing"` (spinner) | agent is running (or a subagent is) | **2px** left edge `rgba(111,183,255,.9)` + a light sheen crossing the row every **6s** |
| `data-state="warning"` + hidden "Waiting for answer" / "Waiting for approval" / "Plan awaiting review" | waiting for you: `pendingInteraction.kind` = `question`, `approval` or `plan-review` | **3px** amber edge that **breathes** (`dsh-st-breathe 2s ease-in-out infinite`, `rgba(255,180,84,.98) ↔ .28`, inner glow `inset 12px 0 16px -14px`); title `#ffd7a3` |
| `data-state="done"` + hidden "Completed" | run finished and has not been opened | **3px** static green left edge `rgba(74,222,128,.92)` |
| no status element | idle | nothing |

If the DOM signal is ever missing (e.g. after a DSH upgrade), the script falls back to the row's React fiber: `node.running`, `node.runningSubagentCount`, `node.completed` and `node.pendingInteraction` — the same fields the app itself uses to render the dot.

**Other modes — measured, not guessed:** the session model exposes **only** those four states. The design-system `StateDot` supports an `error` colour, but the sidebar never emits it for a session (there is no error field in the session status), so this plugin deliberately adds **no red**. There is no queued/paused session state in this DSH build either. Idle rows get no marker.

**Priority, top to bottom:** selected/open row (blue pill + `3px` `#6fb7ff` edge, specificity `(0,4,0)`, never `!important`) → waiting (breathing amber) → running (blue sheen) → finished, unopened (static green) → idle (nothing). Two deliberate exceptions: the script never paints green on a row that is already open, and **waiting is never suppressed on the open row** — the blue backdrop stays and only the edge becomes the amber pulse, because the moment you look at the row is the moment the state matters most. The CSS reason is one line: an `animation` overrides any plain `box-shadow` declaration regardless of specificity, and the selected edge beats the *static* state edges by specificity alone.

**How “finished until opened” stays true:** the app's own `completionUnread` lives in client memory and is **not** set for the session currently open in the main view; it is lost on a page reload. The script therefore also records the finish mark in **`sessionStorage` for this tab** (key `dsh-st-done-v1`): it survives a reload, is removed the moment you click/select the row, and is not carried to another tab. `localStorage` is deliberately not used — a finish reminder belongs to the tab where you saw it finish, not to every future tab. A row that stops running without being opened also gets one confirmation round (≈700 ms) before it turns green, so a single click during that round is enough to prevent it.

**Folder aggregate — the loudest child wins.** In the same pass the script groups session rows by their `groupSection` container and raises the loudest state to the folder row as `data-dsh-agg="wait"` or `"live"`. The count badge then turns amber (background `rgba(255,180,84,.18)`, text `#ffc06e`) and the folder icon `#ffb454` when something in that folder waits, or blue-tinted (background `rgba(111,183,255,.16)`, text `#9ecbff`) when something in it runs. Waiting outranks running on purpose: what needs you is more urgent than activity that does not. The colour is painted by the sheet from that one attribute, so the badge and the icon can never disagree with each other.

**The collapsed-folder limitation, stated plainly:** a **collapsed** folder renders **no child rows at all** — the app emits `group.sessions: []` while it is closed — so there is nothing to aggregate and **its badge deliberately stays neutral**. The plugin never paints a colour from stale memory of a session that is no longer on screen; a neutral *colour* on a collapsed folder's badge means "not known", not "idle". Expanding the folder lets the next pass colour it.

**No layout movement, no extra height, no extra DOM:** every marker is drawn on the session row itself. The running sheen is one `::before` — **55%** of the row wide, `20%` taller above and below, a `transparent → rgba(111,183,255,.26) → transparent` gradient skewed `-12deg`, travelling `translateX(-120%) → 220%` over **`6s linear infinite`**, at `z-index:0` with `pointer-events:none`; `overflow:hidden` is applied to **running rows only** so the strip is clipped against the app's own corners. Waiting is **not** a pseudo-element at all: it is a two-step keyframe on the row's own `box-shadow`. The nesting guide is a `::after` on the session row — a 1px line at `left: 9px`, `2px` above and `2px` below the row box, so consecutive rows join into one line. Direct children of a row are `position:relative; z-index:1`, so the text is always painted **above** the light. **No flat tint is added to the row** — the card background stays exactly as the app renders it. The row stays **32px** tall (measured in `0.2.2-rc.5`) and the sheet declares no corner radius: the corners are the app's. Under `prefers-reduced-motion: reduce` both animations are removed (`animation:none`): the sheen rests at `translateX(25%) skewX(-12deg)` and the waiting row keeps a static amber edge and glow, so the colour still carries the state.

**The repaint loop is bounded:** the script repaints on a `700ms` timer plus a `MutationObserver` debounced to `150ms`; it writes only its own three state classes on session rows and one `data-dsh-agg` attribute on folder rows, and only when the value actually changed.

## Build

```bash
npm run build     # embeds src/sheet.css + src/count.js + src/status.js into lib/index.mjs,
                  # copies lib/sheet.css + lib/count.js + lib/status.js, writes lib/index.d.ts
```

No dependencies: the only authoring surface is `src/` (`sheet.css`, `count.js`, `status.js`, `index.mjs`). `prepack` runs the same build, so `npm pack` / `npm publish` is always consistent with `src/`.

⚠ **Build trap (measured):** embed the sources with a **replacer function** — `template.replace('__COUNT_SCRIPT__', () => JSON.stringify(count))`. Passing the JSON text directly makes `String.replace` interpret `$` patterns, and `$'` (from `'__reactFiber$'`) silently splices the rest of the template into the middle of the string, producing a syntactically invalid `lib/index.mjs`.

## Themes

Every colour meant to be themed is a CSS custom property on `:root`. Pick a preset by dropping one block into any custom-CSS slot your setup already has (or append it to the sheet) — no rebuild required.

**DeepSeek Cyan — the default**

```css
:root { --dsh-st-folder-icon: #6fb7ff; --dsh-st-accent: #6fb7ff; }
```

**Warm Amber**

```css
:root {
  --dsh-st-folder-top: rgba(255, 196, 120, .12);
  --dsh-st-folder-bottom: rgba(255, 196, 120, .05);
  --dsh-st-folder-top-hover: rgba(255, 196, 120, .17);
  --dsh-st-folder-bottom-hover: rgba(255, 196, 120, .09);
  --dsh-st-folder-ring: rgba(255, 196, 120, .16);
  --dsh-st-folder-icon: #ffb454;
  --dsh-st-accent: #ffb454;
  --dsh-st-session-fg: rgba(255, 240, 220, .66);
  --dsh-st-session-fg-hover: rgba(255, 240, 220, .95);
}
```

**Nordic Emerald**

```css
:root {
  --dsh-st-folder-top: rgba(120, 255, 200, .10);
  --dsh-st-folder-bottom: rgba(120, 255, 200, .04);
  --dsh-st-folder-top-hover: rgba(120, 255, 200, .15);
  --dsh-st-folder-bottom-hover: rgba(120, 255, 200, .08);
  --dsh-st-folder-ring: rgba(120, 255, 200, .14);
  --dsh-st-folder-icon: #5fe3b0;
  --dsh-st-accent: #5fe3b0;
}
```

**Minimal Slate — no accent edge, calmest**

```css
:root {
  --dsh-st-folder-top: rgba(255, 255, 255, .055);
  --dsh-st-folder-bottom: rgba(255, 255, 255, .025);
  --dsh-st-folder-top-hover: rgba(255, 255, 255, .085);
  --dsh-st-folder-bottom-hover: rgba(255, 255, 255, .05);
  --dsh-st-folder-icon: #9aa4b2;
  --dsh-st-accent: transparent;
  --dsh-st-session-fg: rgba(249, 250, 251, .60);
}
```

Individual knobs: `--dsh-st-folder-top` · `--dsh-st-folder-bottom` · `--dsh-st-folder-top-hover` · `--dsh-st-folder-bottom-hover` · `--dsh-st-folder-ring` · `--dsh-st-folder-fg` · `--dsh-st-folder-icon` · `--dsh-st-session-fg` · `--dsh-st-session-fg-hover` · `--dsh-st-accent` · `--dsh-st-active-bg` · `--dsh-st-active-edge` · `--dsh-st-count-bg` · `--dsh-st-count-fg` · `--dsh-st-count-size` · `--dsh-st-count-box` · `--dsh-st-live-edge` · `--dsh-st-wait-edge` · `--dsh-st-done-edge` · `--dsh-st-guide` · `--dsh-st-guide-x`.

> **State colours are CSS, not baked assets — but two of them are literals.** The static edges read `--dsh-st-live-edge` (`2px`) and `--dsh-st-done-edge` (`3px`), the reduced-motion resting amber edge reads `--dsh-st-wait-edge`, and the nesting guide reads `--dsh-st-guide` / `--dsh-st-guide-x`. The running sheen's gradient and the two `box-shadow` stops of the breathing pulse are literal `rgba(111,183,255,.26)` and `rgba(255,180,84,.98 / .28)` inside the status block of `src/sheet.css`, so recolouring those means editing the `dsh-st-sheen` gradient or the `dsh-st-breathe` keyframes — not the variables.

**Louder "you are here"** (a brighter shell, still readable):

```css
:root { --dsh-st-active-bg: rgba(111, 183, 255, .30); --dsh-st-active-edge: 4px; }
```

**Quietest active state** (edge only, no shell):

```css
:root { --dsh-st-active-bg: transparent; --dsh-st-active-edge: 3px; }
```

> Set `--dsh-st-accent: transparent` to remove the selected-session edge line — on an Arabic (RTL) label inside an LTR chrome the left-hand edge can read oddly, and the sidebar's existing selection background already carries the signal. For the same reason the edge is a physical `inset` (always the same side) rather than a logical `inset-inline-start`, which would jump sides whenever the text direction does.

## License

MIT

