# Altitude: open work and the checks every change gets

The backlog for the Altitude theme on this branch (see README.md for what is built). "Reported" marks
what the owner saw in the running app; those items are not measured yet.

## To do

1. **Run trace as code, one card per turn.** Waiting for the owner's go-ahead.
   - The mockup (palette-mockup v18) lists every step of a turn in one card: thinking, skills,
     searches, a delegation, the subagent's own steps on a second lane, edits, the answer. One SVG,
     computed from the rows' positions, draws the lanes, the nodes, and the curves where the subagent
     lane forks off and rejoins.
   - Hermes splits a turn into separate parts: thinking block, tool groups, text between them, and a
     delegation card with one row per subagent. A subagent's own steps live in its child session.
   - The CSS version draws a lane piece per row and joins neighbouring cards with `:has(+ …)` rules.
     It breaks whenever anything sits between two parts: cut ends, lines past the card, overlapping
     pieces that darken, a curve hanging in the corner. Do not patch it further.
   - Plan: a React component that takes the turn's parts in order and renders one card with one SVG
     lane (a port of the mockup's `draw()`); Hermes' own look keeps today's rendering.
   - First check: whether a finished subagent's step history reaches the parent chat, or must be
     read from the child session.
2. **Hover fills are not centred or aligned** (reported). The hover fills Altitude added or changed
   sit off-centre on their content and out of line with their neighbours.
   - Fix: for every control the theme styles (title band, rail, sidebar rows and cards, tabs, menus,
     trace rows, status line), the hover fill's box is centred on the content (equal space each side)
     and lines up with the same control's selected state and with its siblings.
3. **Chat tabs change width when one is selected** (reported). Separate from the sliding tab card:
   the tabs themselves grow or shrink. Fix: find what changes size on selection (weight, padding,
   the live-mark slot, the close button) and keep each tab's width the same selected or not.
4. **Agent Station** from the mockup (the right column: main agent state, subagents, tokens,
   changes). Not built.
5. **Finished trace card's header** (the summary line a settled run folds into). Not designed yet;
   do it with item 1.
6. **Font size in the installer**: Cormorant Garamond and Inter add 2.1 MB. A Latin-only subset
   halves that but drops Cyrillic, Greek and Vietnamese. The owner decides.
7. **Leaving mark is unused**: `use-leaving-mark.ts` (and its test) marks the card just deselected so
   the red sunset pass could run; that pass is removed. Delete the hook, or keep it for a future
   leaving animation. The owner decides.
8. **Usage dock** (owner's idea; reference picture, not to be copied:
   `.altitude-sandbox/refs/usage-dock-ref.png`, kept out of git because it is someone else's
   artwork). In the picture a black side panel grows out of the screen edge with concave, poured
   curves where it meets the wallpaper; inside it, one ring per AI provider (its logo in the
   centre, the ring filled to the share of its quota used, the percentage under it), and a settings
   button at the foot.
   - What to take: at-a-glance model quota per provider, as rings, in a dark panel that grows out
     of the window's edge.
   - Fitting it to Altitude: the rings use the trace's line language (1.6px strokes, the lane
     colours), not the picture's neon; the percentage in the body face with tabular numbers; the
     panel's poured curve only where it leaves the window edge, like the subagent fork's S-curve,
     so the curve is a shared motif rather than new decoration. In Ink it can grow out of the black
     rail; in Night and Black out of the window's sky.
   - Where: the rail's foot (above Settings) or the Agent Station column (item 4); decide with item 4.
   - First check: whether Hermes knows each provider's usage and limit (the model picker shows
     usage lines per provider group; find their source and whether a limit or reset time comes with
     it). Without a real limit there is no honest percentage: show spend or tokens instead, or wait.

## Open questions for the owner

- Should the "Thinking" switch in the model picker take the blue accent?
- Is the owner's own Hermes theme set to `github` on purpose?
- Delete the sandbox's two cron jobs ("Nightly digest", "Morning report")?
- Delete the old skin files kept in the Hermes scratch folder (`sandbox-skins-backup`) and the
  screenshots under `.altitude-sandbox/shots`?

## Checks every visual change gets, before it is called done

The first four are new; the earlier rounds only checked static screens with nothing under the pointer.

- **Hover:** hover every control the change touches; measure the hover fill's box against the
  content's box (left and right space equal within 1px, top and bottom too) and against its siblings.
- **State changes:** measure each element's box before and after select, open, collapse and
  running→done. Nothing outside the changed element may move or resize.
- **Real data, not only the mock's short cases:** long titles, many tabs, a run with thinking and
  text between tool groups, several subagents.
- **The owner's screenshot as the test:** when the owner reports a problem, reproduce that exact
  screen first and show the same screen fixed.
- Night and Day, each with the open-ends sweep clean (`steps/open-ends-sweep.mjs`).
- Contrast from screen pixels (`steps/contrast.mjs` + `contrast.py`), at least 4.5:1, with the
  measured cards in view, not under the list's edge fade.
- A screenshot of the changed screen, checked by eye, at 1x and zoomed in.
