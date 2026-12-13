# herdr-float-term

A **herdr-app mod** (plugin): a small JavaScript pair that runs inside the
Herdr desktop app. This repo is the mod's source; the running app only reads
mods from its own home folder.

`cmd-shift-f` floats a terminal over the window in the focused pane's folder.
Two mods make it: `float-term` is the driver that starts the shell and opens
the dialog, and `float-term-bar` draws the title bar above the terminal with
`−` (put away), `↗` (show as a tab) and `✕` (end it). They are one feature and
must stay in step.

## First, always

**Before any task in this repo, read `~/.config/herdr-app/AGENTS.md`.**

The Herdr app writes that guide itself and rewrites it on every start, so it
always matches the installed version. It is the source of truth for mods:
the gpui-kit way of drawing UI, the `herdr` module (`props`, `run`,
`openOverlay`, `shared`, `exec`, …), the mod folder format (`main.js`,
`mod.json`), layouts, keys, commands, and the `herdr-app` CLI. If that guide
and this file disagree, that guide wins. Re-read it every session — never
work from memory of it — and never edit it or the `.d.ts` files beside it;
the app rewrites those.

## The mods

- Installed names: `float-term` (folder `mods/float-term/`) and
  `float-term-bar` (folder `mods/float-term-bar/`). Keep them unless renaming
  everywhere at once, including the driver's `BAR` constant, the overlay's
  `content.mod`, and the person's `keys.json`.
- Both are `"place": "none"`. `float-term`'s `mod.json` declares the 2×2
  frameless launcher overlay; the bar is placed by the driver's dialog layout.
- **The float must be `kind: "dialog"`, not `kind: "window"`.** Only a dialog
  hands its layout's terminal the keyboard as it opens; a window's terminal
  waits for a click. The visible costs are the dialog's dim over the work and
  its modality (clicks beside it don't reach the background). This is not a
  style choice — it is the whole reason the mod feels right.
- **Don't add a clear-screen or key nudge.** The dialog's terminal paints on
  open by itself; a `^L` sent too early shows up as a literal `^L` in the
  shell.
- **`pane.focus` cannot reach a terminal inside an overlay.** It falls back
  to the tab's pane and shows that tab (a visible flash). Never use it to
  focus the float.
- **`cmd-w` while the float has the keyboard acts on the tab behind it.**
  `✕` is the way to end the shell; don't bind or simulate a tab close from
  the bar that would surprise the person.
- **Nothing here runs a program or touches a file.** The mods only use
  `shared`/`setShared`, `openOverlay`/`closeOverlay`, `props`, live data
  (`panes`, `terminals`, `spaces`, `focused`) and `run`. Adding `exec`, `hc`,
  `fetch`, `readTextFile` or `writeTextFile` is a product decision, not a
  refactor.
- State is shared `"float-term"`: `{ terminal, overlay, open }`. The driver
  writes all three; the bar sets `open: true` in `init` and clears `overlay`
  and `open` in its final `close()`, leaving a newer window's state alone.
  Keep that guard: without it a restart or layout switch leaves the key
  closing a window that is already gone.
- `init` runs for real during `herdr-app check`. Keep
  `if (checking()) return;` before anything that opens a tab or a window.
- The driver waits 50 ms at a time up to 3 s for the new terminal, then
  400 ms for the shell's prompt. Those are a core round trip and a prompt,
  not padding.

## Layout

A herdr.dev-style mod package: the mods it needs, the key snippet to merge,
the tests, the recipe and the preview. No layout file ships; the mod needs no
layout change at all.

```
mods/float-term/         the driver: main.js (the View), mod.json, jsconfig.json
mods/float-term-bar/     the title bar: main.js (the View), mod.json, jsconfig.json
test/mod/                both mods' tests over host stand-ins
test/stubs/              the host stand-in (herdr, gpui-kit, gpui-base) and
                         the module hooks that install it
test/quality/, tools/    the quality gate npm test runs after the mod's tests
.github/workflows/       CI: npm test on Linux and macOS, one workflow each
assets/src/preview.html  the mockup preview.png is rendered from
preview.png              the gallery card (1400×859), a mockup with sample text
keys.json                the section to merge into the app home's keys.json
RECIPE.md                the brief to rebuild all of this from scratch
```

## Developing

1. The app only reads its own home, and doesn't hot-reload a symlinked mod.
   To test, copy the mods there:
   `rsync -a --delete --exclude gpui-kit.d.ts --exclude herdr.d.ts mods/float-term/ ~/.config/herdr-app/mods/float-term/`
   (the same for `mods/float-term-bar/`). This machine's mods are already
   installed, and its `keys.json` already has `cmd-shift-f`.
2. Saving a file hot-reloads every copy in the window; a broken save keeps
   the old version running and shows in `herdr-app status`. Edit here, then
   copy; never edit the installed copy.
3. After every change: `herdr-app check ~/.config/herdr-app/mods/<name>` for
   each mod. It exits nonzero with the exact error. Never call a mod done
   without a passing check — and trying it in the app.
4. `npm ci && npm test` runs both mods' tests and the quality gate. Node 24
   or newer (`.nvmrc`, `engines`): the tests need `module.registerHooks`.
   The host stand-in fakes `Date.now`, so the 3-second wait costs no real
   time; advance it with `cx.sleep` or `advance()`.
5. `herdr-app shot [file.png]` saves the current window frame when debugging
   the drawn bar. `herdr-app do mod.open:float-term` opens the float from a
   shell. A shot shows the person's work behind the dialog: never commit one.

### Code

- Comments are allowed and wanted here: the mods say why the tricky parts
  are the way they are (the dialog, the timings, the `open` flag). RECIPE.md's
  Watch out carries the platform reasons regardless.
- JavaScript is functions; the one class per mod is the View Herdr requires.
- `npm test` runs the tests in `test/mod/`, then the quality gate in
  `test/quality/`: eslint (size and complexity limits, the one class per mod,
  no eslint-disable escapes, no shadowing) and jscpd (no copied code).
- The tests drive the real `main.js` through `test/stubs/host.mjs`. A new
  host call goes in the stand-in first; the tests set live data by assigning
  the `host` arrays.
- CI runs the same `npm test` (`.github/workflows/tests.yml`) on Linux and
  macOS, one workflow each (`linux.yml`, `macos.yml`), for every pull request
  and every push to `master`.

## Sharing (herdr.dev/mods)

- Write/refresh `RECIPE.md` from the real files, keep `preview.png` current,
  put this folder in a public GitHub repo and add the topic `herdr-mod`; it
  shows up at herdr.dev/mods within the hour.
- `preview.png` is a mockup with sample text, rendered from
  `assets/src/preview.html` (880×540, headless Chrome at 1.591×):

  ```sh
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    --headless=new --hide-scrollbars \
    --screenshot=preview.png --window-size=880,540 \
    --force-device-scale-factor=1.591 \
    "file://$PWD/assets/src/preview.html"
  ```

  Change the mockup, not the PNG, and re-render.
- A `keys.json` here is never installed directly: merge its section into the
  app home's `keys.json`, and ask before replacing `cmd-shift-f` if it is
  already in use.
