# Altitude — a theme for Hermes desktop, developed in a sandboxed copy

This folder lives on the `altitude` branch of a local copy of Hermes (`hermes-agent`). Nothing here
touches the owner's installed Hermes: the app runs from this checkout with its own Hermes home,
Electron data, backend and a mock model (see `sandbox.ts`).

## Files

| Path | What it is |
|---|---|
| `apps/desktop/src/themes/altitude/` | The theme itself, built into the app (see "Built-in theme" below): `altitude.css` holds the rules both modes share (surfaces, a softened radius scale, menus and popovers, settings cards and pick-one controls, agent cards with their painted covers dark when closed and in full colour when open, the agent page's painted hero, code inside message bubbles, the task stack and working marks while a turn runs, the run trace, separate column cards, state marks, tabs, composer, approval deck, message bubbles) and reads only `--alt-*` variables and the app's `--agent-cover`; `night.css` and `day.css` hold each mode's `--alt-*` variables (Night: violet window, navy panels, blue accent; Day: calm grey-blue surfaces, dark ink accent); `fonts.css` declares the bundled faces; `index.ts` registers the theme. |
| `sandbox.ts` | Starts the repository's mock model server and this checkout's desktop app in isolation: own `HERMES_HOME`, Electron user data and backend, API keys stripped, no `hermes://` registration, a CDP port for probes. Command approvals stay on (`approvals.mode: manual`), unlike the e2e config it reuses, so the mock's scripted `rm -rf` waits for a click. |
| `restart.sh` | Stops only processes whose command line names this checkout, then relaunches the sandbox. |
| `look.sh` | Sets the sandbox's `display.skin` to `altitude` (never the owner's config) and its colour mode: `night` is dark mode, `day` light mode; then restarts it. |
| `probe.mjs`, `steps/*.mjs` | Attach to the sandbox over CDP and run one step: screenshots, DOM outlines, seeding chats, motion frames, contrast samples. |
| `contrast.py` | Turns a `steps/contrast.mjs` capture into a WCAG report, sampling the ground just above each text. Exits 1 when any text is under 4.5:1. |

## Run it (from the repository root)

1. Dependencies, once: `uv sync --frozen --python 3.14`, then
   `pnpm install --frozen-lockfile --trust-lockfile --prod=false --filter "{./apps/desktop}..." --filter "{./tests-js}..."`
   (on Windows this can fail with "os error 32" while linking; running it again works), then `pnpm run build` in `apps/desktop`.
2. App: `bash altitude/restart.sh`, then `bash altitude/look.sh night` (or `day`).
3. Contrast: `SHOT=c node altitude/probe.mjs 9333 altitude/steps/contrast.mjs`, then
   `.venv/Scripts/python.exe altitude/contrast.py .altitude-sandbox/shots/c.png`

`.altitude-sandbox/` (the sandbox's Hermes home, chats and screenshots) is excluded from git through
`.git/info/exclude`.

## What the theme cannot do

These need a code change in `apps/desktop`, not CSS:

- ~~One run-trace card per turn.~~ Built: see "Turn trace" below.

The approval deck needs no code: Hermes' `CardStack` already promotes the next card from behind, lifts the answered
one away and takes swipes, with reduced motion honoured. The theme only paints its surface (`tool-approval-stack`).

## Code changes on this branch

- **Built-in theme** (`themes/altitude/index.ts`, registered in `themes/presets.ts` `BUILTIN_THEMES`). Altitude
  is one theme with two modes: Hermes' dark mode paints Night, light mode paints Day, so the Appearance mode switch
  moves between them. Its palette comes from Hermes skin colour seeds through `skinToDesktopTheme`, the same
  conversion a skin in `$HERMES_HOME/skins` gets. Its three stylesheets are imported as text (`?raw`) and injected
  as the theme's `customCSS` only while Altitude is chosen; a built-in theme's CSS has no length limit, unlike a
  skin file's 32 768 characters. Hermes' own Portal look is unchanged and stays in the theme picker. Altitude is
  listed only in the redesigned shell (`skinInShell`), because its CSS styles nothing in the classic one.
  Type: Cormorant Garamond for display (page and panel titles, agent names on their covers), Inter for every other
  line, JetBrains Mono kept for code and the status line. Both faces are bundled under `src/fonts/` with their SIL
  OFL licences (Cormorant Garamond 1.2 MB, Inter 0.9 MB, full character sets); a font the person picks in
  Appearance still leads. Tests: `themes/altitude/altitude.test.ts` (the `ui-node` Vitest project keeps the
  stylesheets' text, `vitest.config.ts`).

  Two more built-in themes use the same rules with their own variables, one look in both colour modes:
  **Altitude · Black** (`black.css`: a #000 window, graphite panels, white ink, cruising blue for live work) and
  **Altitude · Ink** (`ink.css`: the rail and chat list black, the title band and the stage white). Hermes computes
  its ink tokens (`--portal-text-*`, `--ui-text-*`, the raw ink ramp, the sidebar inks) once on `:root` from
  `--ui-base`, so Ink declares them again on the black panels from a light `--ui-base`, with the panels' own
  `--alt-*` surfaces and the roles altitude.css derives from them. A token Hermes adds later and derives the same
  way would show dark-on-dark in Ink's panels until it is added there too.
- **Agent card covers** (`app/chat/sidebar/portal/agent-covers.ts`, used by `portal-agent-groups.tsx`). The app
  ships six public-domain paintings of Hermes (Mercury), cropped to the card's 5:1 strip (`assets/agent-cover-*.avif`,
  63 KB together), and hands each card its own as the `--agent-cover` variable with `data-agent-cover`. The default
  agent takes Tiepolo's Mercury; the others follow in key order, so a cover stays with its agent through reorder,
  search, and hiding. Portal's own CSS never reads the variable, so Hermes' look is unchanged; the Altitude themes
  paint it. Tests: `app/chat/sidebar/portal/agent-covers.test.ts`.
- **Leaving mark** (`app/chat/sidebar/portal/use-leaving-mark.ts`). The card just deselected carries
  `data-leaving-agent` until its own animation ends (2 s at most), because a CSS animation only starts when its
  selector begins to match. Tests: `use-leaving-mark.test.tsx`. No Altitude rule reads it since the red
  sunrise and sunset passes were removed; see TODO.md.

  The Altitude themes show every closed card as its painting at dusk: dark (38–42% brightness) and nearly grey
  (25% saturation), veiled on the text side. The open agent's painting comes into full colour at 90% brightness
  over 1.1 s, so open and closed read apart at a glance: the same card measured 113 open and 50 closed (mean
  brightness, 0–255, on the painting side). White text keeps at least 4.5:1 on every card in view.

  | Cover | Painting | Source |
  |---|---|---|
  | `tiepolo-aeneas` | Giovanni Battista Tiepolo, *Mercury Appearing to Aeneas*, 1757 | [Commons](https://commons.wikimedia.org/wiki/File:Giovanni_Battista_Tiepolo_-_Mercury_Appearing_to_Aeneas_-_WGA22338.jpg) |
  | `turner-argus` | J. M. W. Turner, *Mercury and Argus*, before 1836 | [Commons](https://commons.wikimedia.org/wiki/File:Turner_-_Mercury_and_Argus,_before_1836.jpg) |
  | `lorrain-apollo` | Claude Lorrain, *Landscape with Apollo and Mercury*, 1660 | [Commons](https://commons.wikimedia.org/wiki/File:Claude_Lorrain_-_Landscape_with_Apollo_and_Mercury_-_WGA05007.jpg) |
  | `turner-herse` | J. M. W. Turner, *Mercury and Herse*, 1811 | [Commons](https://commons.wikimedia.org/wiki/File:Turner_-_Mercury_and_Herse_1811_Private_Collection.jpg) |
  | `rubens-argus` | Peter Paul Rubens, *Mercury and Argus*, 1636–1638 | [Commons](https://commons.wikimedia.org/wiki/File:Peter_Paul_Rubens_-_Mercury_and_Argos,_1636-1638.jpg) |
  | `bril-argus` | Paul Bril, *Landscape with Mercury and Argus*, 1606 | [Commons](https://commons.wikimedia.org/wiki/File:Paul_Bril_-_Landscape_with_Mercury_and_Argus_-_WGA03194.jpg) |

  Commons marks all six files public domain. Lorrain's *Evening Landscape with Mercury and Battus* was left out: its
  photograph there is CC BY-SA 4.0.

  The agent page shows the same painting in its hero band: each cover also ships a 1200x628 crop
  (`assets/agent-hero-*.avif`, 290 KB together), the sidebar shares its deal through `$agentCovers`, and the agent page
  passes the agent's cover to `PageHero` (`app/redesign/page-hero.tsx`) as `--agent-cover-hero`. Hermes' look keeps
  its tide art; the Altitude themes paint the painting there, faded into the stage away from the title.
- **Title band** (`app/redesign/portal-title-band.tsx`, mounted in `app/contrib/controller.tsx`; layout in
  `app/redesign/portal-shell.css`). A band across the window's top, above the rail and the panels: the focused chat's
  agent and project (its git repo, else its folder, else its title) on the left, a command-palette search centred on
  the window, and the native window controls at its end. Hermes' look keeps it hidden; a theme shows it by setting
  `--portal-title-band: on` on `:root` (read with a CSS style query, from 640px wide). While it shows, the band drags
  the window and clears the native chrome, so the rail and the panel headers no longer reserve that space, and a page
  opens under it. Tests: `app/redesign/portal-title-band.test.ts`.

  A theme can also make the band slimmer than the redesign's 60px: with the band on, `--portal-title-band-native: 40`
  (a whole number of px, from 34 to 60) asks for that height. `store/theme-switches.ts` reads it, the band sends it to
  main (`setTitleBarBand`, IPC `hermes:titlebar-band`), and `electron/window-chrome-bands.ts` moves the chat windows'
  native controls to that height. The theme sets `--portal-title-band-height` to match. Hermes' own look sends no
  height and keeps 60px. Tests: `electron/window-chrome-bands.test.ts`, `store/theme-switches.test.tsx`.

  The Altitude theme turns it on at 36px and splits Hermes' single frame into separate cards: the rail, the chat list and
  the stage each sit in their own rounded card with an 8px gap. The gap is the seam between two cards, so the resize
  sash's hairline is hidden; its grab bar still shows on hover, held inside the cards' corners. The icon-only rail of
  the design is Hermes' own collapsed rail: drag the rail's edge inward to collapse it (Hermes remembers the choice).
- **Effort ladder in the model picker** (`app/shell/model-edit-submenu.tsx`). The options submenu's Effort radio
  group carries `data-effort-steps`, and each level carries `data-effort-label` with the name it shows. Hermes' own
  look ignores both. Altitude draws the levels as the composer's effort ladder at menu size: one bar per level,
  rising left to right, filled up to the chosen level in the ladder's colours, with the chosen level's name on the
  Effort heading row. The level names stay the rows' accessible names.

  Altitude also gives every dropdown, context menu and the rail's Settings menu one look, taken from the approved
  comp: a 16px card with a top-lit fill, rows inset 6px with 9px corners and a soft lift under the row in reach, a
  filled search field instead of a ruled-off one, and small muted group headings. In the model picker the star
  shows on the row in reach or on a favourite, and the current model's check takes the live colour.

- **Turn trace** (`store/theme-switches.ts` `$themeRunTrace`; `components/assistant-ui/thread/turn-trace.tsx` and
  `trace-layout.ts`, used by `response-group.tsx`; `ToolRun` in `components/assistant-ui/tool/fallback.tsx`). Hermes
  folds a working turn's tool calls into a one-line ticker and shows each part of a turn on its own. A theme that
  sets `--portal-run-trace: on` on `:root` gets each response (the turn's assistant messages and background
  results) as one card:
  - a header: "Working" while the turn works, then "Worked for 1:12", with the number of steps and subagents;
  - every step under it (thinking, each tool call, each subagent, a background result) on one lane, drawn as a
    single SVG from the rows' measured positions, so the line always meets each node;
  - subagents on a second lane that forks off the main one and rejoins it with a curve;
  - text the agent writes between steps as a quiet line inside the card; the answer after the last step stays
    outside it.

  Tool calls stay listed, live or settled. A turn that finishes on screen folds to its header 1.4s later, a turn
  loaded from history starts folded, and clicking the header opens or closes it. The component marks each part
  with `data-trace-part` (`in`, `say` or `tail`) for the theme's CSS. Tests: `trace-layout.test.ts` and the "tool
  run drawn as a trace" cases in `tool-group.test.tsx`.

  The Altitude themes turn it on and style the card (`altitude.css`, section "Run trace"): each step is a 34px row
  50px in from the card's edge, the running step gets a fill, a finished subagent's node is an open ring, and a
  failed step's node takes the attention colour. The rules use `:not(#alt)` to outrank Hermes' long tool-group
  selectors. To look at it: `steps/send-turn.mjs` sends a scripted turn (thinking, commands, a file read, two
  subagents, text between steps) through the mock server's `E2E_STEPS` script in
  `tests-js/scripts/mock-server.ts`, and `trace-run.sh` rebuilds, sends it and takes screenshots live and settled.
- **Chat tab live mark** (`app/chat/sidebar/portal/portal-live-mark.tsx` `PortalTabLiveMark`, used by
  `app/chat/session-tile.tsx` and `app/contrib/controller.tsx`). A Portal chat tab shows the sidebar row's mark
  for the same chat while it is working, delegating, waiting on an answer, or finished but unread, and the state
  joins the tab's accessible name. A settled or draft chat's tab stays bare, as Hermes draws it: the empty lead
  slot is hidden (`app/redesign/portal-shell.css`, `[data-slot='pane-tab-lead']` in
  `components/pane-shell/tree/renderer/tree-group.tsx`), so its title does not move. Tests:
  `app/chat/sidebar/portal/portal-tab-live-mark.test.tsx`.
- **Sliding tab card** (`components/ui/pane-tab.tsx` `useTabGlide`, styled in `app/redesign/portal-shell.css`). The
  active tab's fill is one card in the tab strip that glides to the newly selected tab (Hermes' `--portal-motion-tab`,
  as the page tab bar's underline glides), measured from the active tab's box so it also follows a tab that grows or
  is dragged. Portal only; hover keeps each tab's own fill so the card always marks the open tab; reduced motion
  jumps. The Altitude theme paints the card (`[data-slot='pane-tab-glide']`). Tests: `components/ui/pane-tab-glide.test.tsx`.
- **Composer pills** (`app/chat/composer/pill-motion.tsx`, used by `model-pill.tsx` and `reasoning-pill.tsx`, styled
  in `app/redesign/portal-composer.css`). In Portal, a changed model name or effort label erases and types in
  letter by letter with the sidebar's `PortalTypeLabel` transition, and the effort pill gains a ladder: one rising
  bar per step of the shared effort scale, lit up to the level the route sends (a clamped Ultra lights Max).
  Classic is unchanged. The Altitude themes colour the lit bars from `--alt-ladder-low` to `--alt-ladder-high`.
  Tests: `app/chat/composer/pill-motion.test.tsx`. The mock backend rejects model and effort changes, so in the
  sandbox a pick types in and then types back.
