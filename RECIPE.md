# Floating terminal

Press `cmd-shift-f` and a terminal floats over the Herdr window: a fresh
shell in the folder of the pane you're in, the keyboard already in it, and a
slim bar above it saying what shell it is and where. `−` puts it away without
ending it, `↗` shows the same shell as a tab, `✕` ends it. Pressing the key
again brings the same shell back, scrollback and all.

![Floating terminal](preview.png)

## What you see

- **The work behind**, dimmed by the dialog's scrim. Clicks there don't reach
  it while the float is open.
- **The float**, centered: 55% of the window's width and 60% of its height,
  8–9px rounded corners, a 1px `border` line and a shadow, over a
  `#12161c`-like panel background.
- **The bar**, 32px high, `chrome` background, a 1px `border` line along the
  bottom, 10px of side padding, 8px between items, 12px text:
  - the program's name (e.g. `Shell`) in `dim`, and only when the terminal
    reports one;
  - the label in `font_medium` `foreground`, truncated with an ellipsis and
    taking the free width: the pane's name when it has one, else its folder
    with the home folder shortened to `~`, else the pane's title, else the
    terminal's name, else `terminal`;
  - the folder again in `dim`, when the pane has a name;
  - three 22×22 buttons with 4px rounding, `muted` glyphs, hovered to
    `raised` background and `foreground` text: `−` (put it away), `↗` (show
    it as its tab), `✕` (end it). `↗` and `✕` appear only when the shell has
    a pane in a tab.
- **The terminal**, filling the rest of the dialog: the real terminal, its
  prompt at the top, following your terminal font, size and theme.

## How it behaves

- **First press** starts a new tab with `focus: false` (the shown tab stays,
  so the shell never flashes into the split), in the folder of the focused
  pane; then the focused terminal's folder; then the space's folder; else
  the core's default. It watches `terminals()` every 50 ms for up to 3 s for
  the new terminal, waits 400 ms more for the shell to reach its prompt, then
  opens the dialog.
- **No terminal in 3 s**: the launcher closes itself and nothing floats.
- **Press while open** closes the dialog and leaves the shell running in its
  tab, last in its space. Shared `"float-term"` goes to
  `{terminal, overlay: null, open: false}`.
- **Press again** floats the same shell when its address is still in
  `terminals()`; otherwise it starts a new one and replaces the address.
- **`−`** is the same as pressing the key while open.
- **`↗`** runs `tab.select {id: <the shell's tab>}` and closes the dialog: the
  shell carries on in the split.
- **`✕`** runs `tab.close {id: <the shell's tab>, confirmed: true}` and closes
  the dialog: the shell and its tab end.
- **Esc** closes the top dialog, the same as `−`.
- **Typing works on open**: the dialog hands its layout's terminal the
  keyboard as it opens, so the first keypress goes to the shell.
- **`cmd-w`** while the float has the keyboard acts on the tab behind it, not
  the float. `✕` is how to end the shell without leaving the float.

## Built from

- `mods/float-term/` — the driver. `mod.json` is
  `{ "place": "none", "title": "Floating terminal", "overlay": { "kind": "window", "width": 2, "height": 2, "frame": "none" } }`:
  `mod.open:float-term` opens it as a 2×2 frameless window that draws nothing
  (`render()` returns an empty `div()`), does its work once in `init` through
  `cx.spawn`, and closes itself with `closeOverlay(props().overlay)`.
- `mods/float-term-bar/` — the title bar. `mod.json` is
  `{ "place": "none", "title": "Floating terminal: title bar" }`; its
  `main.js` exports the one `View` and reads `props().terminal`, falling back
  to shared state for the overlay id.
- The dialog the driver opens:

  ```js
  openOverlay({
    kind: "dialog", modal: true, width: 0.55, height: 0.6,
    layout: {
      type: "column",
      children: [
        { type: "block", size: { px: 32 }, content: { mod: "float-term-bar", props: { terminal } } },
        { type: "block", content: { terminal } },
      ],
    },
  })
  ```

  It returns the overlay id, which is stored so a later press can close it.
- Shared state `"float-term"`, `{ terminal, overlay, open }`: the driver
  writes the shell's address, the overlay id and `open: true`; the bar writes
  `open: true` in `init` and, in its final `close()`, clears `overlay` and
  `open` — unless a newer window already took that slot, which it leaves
  alone. That flag is why a restart or a layout switch can't leave the key
  closing a window that isn't there.
- From `herdr`: `checking`, `props`, `shared`, `setShared`, `openOverlay`,
  `closeOverlay`, `panes`, `terminals`, `spaces`, `focused`, `run`, `home`,
  `theme`. From `gpui-kit`: `View`, `div`; from `gpui-base`: `h_flex`.
  Commands: `tab.new {focus: false, folder?}`, `tab.select {id}`,
  `tab.close {id, confirmed: true}`.
- The key, in `keys.json` under `global`:

  ```json
  "cmd-shift-f": "mod.open:float-term"
  ```

- No layout change: it is an overlay, not a block, and nothing in
  `layouts/` refers to either mod. No programs are run, no files are read or
  written, and nothing reaches the network.

## Watch out

- **It must be `kind: "dialog"`.** Only a dialog hands its layout's terminal
  the keyboard when it opens; a `kind: "window"` overlay's terminal waits for
  a click. The price: the dialog dims the work behind it and, being modal,
  clicks beside it don't reach the background.
- **`pane.focus` cannot reach a terminal block inside an overlay.** It falls
  back to the tab's pane and shows that tab (a visible flash). Don't try to
  focus the float that way.
- **Don't nudge the shell with a clear-screen or a keypress** to "make it
  draw". The dialog's terminal paints on open by itself, and a `^L` sent too
  early shows up as a literal `^L` in the shell.
- **`tab.close` needs `confirmed: true`**, or it asks before closing.
- **The launcher window is 2×2 and draws nothing** on purpose. Don't give it
  a layout or a size: the float is the dialog it opens, not this window.
- **`init` runs for real during `herdr-app check`.** Keep
  `if (checking()) return;` first, or a check would open a tab and an overlay.
- **The timings are a core round trip and a prompt**, not a guess: 50 ms
  polls up to 3 s for the terminal, then 400 ms before opening over it.
- **The `open` flag in shared state** is what makes the key safe after a
  restart or a layout switch. Dropping it brings back "closes a window that
  is already gone".
- **One float per app window**: the state is shared by every copy, and every
  press opens a fresh launcher that reads it.
- **Two mods, one feature.** Rename one and you must rename its folder, the
  `BAR` constant in the driver, the overlay's `content.mod` and the key.
- Neither mod needs an icon or an asset: both are `"place": "none"` and are
  drawn only where the driver puts them.

## Done when

- `herdr-app check` passes on both `float-term` and `float-term-bar`.
- `cmd-shift-f` floats a shell over the window in the focused pane's folder,
  and typing goes into it without a click.
- Pressing `cmd-shift-f` again puts it away; pressing once more shows the same
  shell with its previous prompt and scrollback, and the space still has just
  the one shell tab.
- `−` does the same as the key. `↗` closes the float and shows the shell in
  its tab in the split. `✕` ends the tab and the float.
- Close the shell's tab in the tab bar, then press the key: a new shell
  floats.
- It works unchanged on `main`, `terminals`, `win98` and a personal layout,
  with no edit to any `layouts/*.json`.
