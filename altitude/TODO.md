# Altitude: open work and the checks every change gets

The backlog for the Altitude theme on this branch (see README.md for what is built). "Reported" marks
what the owner saw in the running app; those items are not measured yet.

## To do

1. ~~Run trace as code, one card per turn~~ Done (see README "Turn trace"). The owner chose: text
   between steps is a quiet line inside the card; a subagent shows its own steps while it runs and
   one line once done (no extra request to read its history); a settled turn folds to its header.
   - A finished subagent's steps do not reach the parent chat. A background delegation's row stays
     `dispatched` after its subagents finish (nothing watches it, `delegate-model.ts`), so the card
     draws it as finished.
   - Done: a step's duration survives a reload. The agent's tool executor stores it with the tool
     row as display-only metadata (`display_metadata.tool_result_metadata.duration_s`), which the
     desktop already reads for an edit's diff. The header's "Worked for" is measured from the stored
     times, so it no longer grows with the time since the turn started.
   - Open: after the turn that dispatched them is over, a background subagent's row shows only its
     task, without its result or duration. Its outcome arrives as the separate "Subagent Tasks
     Completed" row, and the full report is inside that row. To fill the subagent's row, the
     notification's stored row would need each task's outcome. Automation admissions accept only a
     closed set of metadata keys (`_AUTOMATION_METADATA` in `gateway/session_automation.py`), and a
     key outside the set refuses the notification (`invalid_params`). So the outcomes would have to
     be added to that set and carried through the admission snapshot.
2. ~~Hover fills are not centred or aligned~~ Done. `steps/hover-sweep.mjs` hovers every control in
   the title band, rail, sidebar, tab strip, chat bar, composer and status line (and, with
   `MENU=model`, the model picker's rows) and measures the fill against the drawn content. Fixed:
   the title-band search (14px / 7px, now 10 / 10), the new-chat agent picker (11 / 14.3, now
   11 / 11.3), the model and effort pills (10 / 7.9, now 10 / 9.9), Load more (off-centre and 8px
   wider than the chat rows; a Hermes bug, fixed in `portal-sidebar.css` with
   `.portal-session-load-more`), and a menu group heading that drew an empty shadow ring on hover
   in Day. 0 flagged in Night, Day, Black and Ink.
3. ~~Chat tabs change width when one is selected~~ Done. Hermes sized chat tabs only while the
   group's active pane was `workspace` (the first chat); with a later chat (`session-tile:<id>`)
   selected every tab grew from 176px to 192px. The rule in `portal-shell.css` now matches both.
   - Same cause, not fixed: the toast anchor rule (`portal-shell.css`, `[data-zone-pane='workspace']
     … composer-dock`) only anchors toasts above the composer while the first chat is selected.
   - Not a width change: selecting a chat can hide or show the Overview pane beside it (Hermes keeps
     it per chat), which widens or narrows the strip; the tabs keep their size and place.
4. **Agent Station** from the mockup (the right column: main agent state, subagents, tokens,
   changes). Not built.
5. ~~Finished trace card's header~~ Done with item 1: "Worked for 1:12 · 8 steps · 2 subagents".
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
9. **Status bar, routines, trace bodies** (owner-approved comp:
   `%LOCALAPPDATA%\hermes\cache\scratch\bar-mockup\v3.html`, with numbered pins and a table that gives
   each bar item its new place).
   - ~~Trace bodies~~ Done. A closed thought shows its first line on its own row in the display
     face's italic (a peek, `message-parts.tsx`, only with the trace on). Text between steps is a
     narration on a diamond node. An opened step's command, output or error sits in one well; the
     exit status is a dot and words; the copy button and the dismiss no longer overlap the exit
     status or the time (times in one column 40px in, the dismiss past it, shown only when the row
     is in reach). Hermes' calm "notice" (a guessed path that was not there) stays calm; only an
     error takes the attention colour. A background result no longer shows the gateway's
     "[INTERNAL NOTIFICATION …]" footer or the transcript path (`hydration.ts` stopped at the
     footer and missed the path before it).
   - Routines in the overview: a state dot per row (the app's state marks: scheduled, running,
     failed or overdue, paused) and the next run; a click opens a popover with schedule, next and
     last run, model, delivery, the last result, the switch, Run now and Open in Routines.
   - ~~Composer in two storeys~~ Done: the field takes the whole upper area, the tools sit on a row
     under it.
   - ~~The status bar goes~~ Done (`--portal-status-corner`): every readout opens from a corner at
     the rail's foot whose dot is the gateway's health. Terminal and Command Center are in the title
     band.
   - Open: "Context" with a fill bar and the token count in the composer's tool row (no percent and
     no ring, so it is never read as a plan limit), with cache, speed and focus time in its popover.
     Today the context meter is one row in the system corner. Its data is built inside the status
     bar's hooks (`use-statusbar-items.tsx`: usage, breakdown, compaction), and the composer has no
     slot for a status item, so it needs its own small surface.
   - Open: approval mode with a pending count in the composer's tool row (today in the corner).
10. ~~Chats column header~~ Done (`--portal-sidebar-compact-head`): "Chats ▾" opens sort and filter,
    search and New chat are icons beside it, Working / Needs input / Unread are chips.
11. ~~Title band~~ Done: Back and Forward, the chat's agent and title as menus, the live pill (running
    and waiting chats across agents), New chat, terminal, Command Center, side panel.
12. ~~Rail customization~~ Done (`--portal-rail-customize`): a "+" panel and right-click items to
    remove, add back and reorder rail pages, kept as the user's own preference; the Market page
    never leaves. Not yet seen with a real plugin page (the sandbox loads none).
13. ~~Icons~~ Done (`--portal-classic-icons`): the thin-line set (Tabler at 1.5, codicons) instead
    of the pixel set. ~~Working marks~~ Done: one ring everywhere; a stalled chat's breathing ring
    was not seen live (the scripted turn never stalls).
14. **The routine ticker never shows in Altitude.** `PortalRoutineTicker` (a running routine's name
    and time, then "finished" for 5 s) is a status bar item (`use-statusbar-items.tsx`, bar-only so
    the system corner leaves it out), and `--portal-status-corner` hides the status bar, so under
    Altitude a running routine shows only as "Running" on its Overview row. It needs a place of its
    own: the title band's live pill, or the system corner's dot.

## Open questions for the owner

- Should the "Thinking" switch in the model picker take the blue accent?
- Is the owner's own Hermes theme set to `github` on purpose?
- Delete the sandbox's two cron jobs ("Nightly digest", "Morning report")?
- Delete the old skin files kept in the Hermes scratch folder (`sandbox-skins-backup`) and the
  screenshots under `.altitude-sandbox/shots`?

## Checks every visual change gets, before it is called done

The first four are new; the earlier rounds only checked static screens with nothing under the pointer.

- **Hover:** `steps/hover-sweep.mjs` (and `MENU=model` for the model picker), in every theme: 0
  flagged. It measures the hover fill against what shows (a glyph's stroke, a chip's edge, text
  clipped to its ellipsis) and flags a centre more than 1px off; `hover-sheet.py` puts the flagged
  controls, hovered and zoomed, on one sheet for a look by eye.
- **State changes:** measure each element's box before and after select, open, collapse and
  running→done (`steps/tabs-select.mjs` for the tab strip). Nothing outside the changed element may
  move or resize.
- **Real data, not only the mock's short cases:** long titles, many tabs, a run with thinking and
  text between tool groups, several subagents.
- **The owner's screenshot as the test:** when the owner reports a problem, reproduce that exact
  screen first and show the same screen fixed.
- Night and Day, each with the open-ends sweep clean (`steps/open-ends-sweep.mjs`).
- Contrast from screen pixels (`steps/contrast.mjs` + `contrast.py`), at least 4.5:1, with the
  measured cards in view, not under the list's edge fade.
- A screenshot of the changed screen, checked by eye, at 1x and zoomed in.
