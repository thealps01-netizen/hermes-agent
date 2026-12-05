# Altitude — a theme for Hermes desktop, developed in a sandboxed copy

This folder lives on the `altitude` branch of a local copy of Hermes (`hermes-agent`). Nothing here
touches the owner's installed Hermes: the app runs from this checkout with its own Hermes home,
Electron data, backend and a mock model (see `sandbox.ts`).

## Files

| Path | What it is |
|---|---|
| `theme/shared.css` | Rules both looks share: surfaces, agent cards, the red pass when an agent card is selected, state marks, tabs, composer, message bubbles. Reads only `--alt-*` variables. |
| `theme/altitude.css`, `theme/altitude-day.css` | Each look's `--alt-*` variables. Night: violet window, navy panels, blue accent. Day: calm grey-blue surfaces, dark ink accent. |
| `theme/build.mjs` | Builds `theme/dist/<name>.yaml` skins (colours + customCSS). With `--install <dir>` it also copies them into a Hermes home's `skins/` folder. Fails when customCSS passes Hermes' 32 768-character limit, which Hermes would otherwise cut silently. |
| `sandbox.ts` | Starts the repository's mock model server and this checkout's desktop app in isolation: own `HERMES_HOME`, Electron user data and backend, API keys stripped, no `hermes://` registration, a CDP port for probes. |
| `restart.sh` | Stops only processes whose command line names this checkout, then relaunches the sandbox. |
| `look.sh` | Sets the sandbox's `display.skin` (never the owner's config) and restarts it. |
| `probe.mjs`, `steps/*.mjs` | Attach to the sandbox over CDP and run one step: screenshots, DOM outlines, seeding chats, motion frames, contrast samples. |
| `contrast.py` | Turns a `steps/contrast.mjs` capture into a WCAG report, sampling the ground just above each text. Exits 1 when any text is under 4.5:1. |

## Run it (from the repository root)

1. Dependencies, once: `uv sync --frozen --python 3.14`, then
   `pnpm install --frozen-lockfile --trust-lockfile --prod=false --filter "{./apps/desktop}..." --filter "{./tests-js}..."`
   (on Windows this can fail with "os error 32" while linking; running it again works), then `pnpm run build` in `apps/desktop`.
2. Theme: `node altitude/theme/build.mjs --install .altitude-sandbox/hermes-home/skins`
3. App: `bash altitude/restart.sh`, then `bash altitude/look.sh altitude` (or `altitude-day`).
4. Contrast: `SHOT=c node altitude/probe.mjs 9333 altitude/steps/contrast.mjs`, then
   `.venv/Scripts/python.exe altitude/contrast.py .altitude-sandbox/shots/c.png`

`.altitude-sandbox/` (the sandbox's Hermes home, chats and screenshots) and `theme/dist/` are excluded from git
through `.git/info/exclude`.

## What the theme cannot do

These need a code change in `apps/desktop`, not CSS:

- Classical paintings on agent cards. Four images are about 80 KB, past the 32 KB customCSS limit, and CSS cannot
  tell agents apart reliably. This needs a per-agent cover setting.
- The approval stack's motion and one run-trace card per turn. Each adds or moves elements.
- The red pass on the card being deselected. A CSS animation starts only when its selector begins to match, so
  only the newly selected card plays it.

## Code changes on this branch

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
