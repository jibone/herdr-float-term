<p align="center">
  <img src="preview.png" width="100%" alt="A Herdr window with a floating terminal dialog over the work: a title bar reading Shell and ~/Projects/herdr-float-term with −, ↗ and ✕, and a shell showing git status">
</p>

<h1 align="center">herdr-float-term</h1>

<p align="center"><strong>A terminal that floats over the <a href="https://herdr.dev">Herdr app</a> at the press of a key: a fresh shell in the folder of the pane you're in, keyboard already in it, and the same shell back every time after that.</strong></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-8E929A?style=flat-square&labelColor=1F1F22" alt="MIT license"></a>
  <a href="https://herdr.dev/mods"><img src="https://img.shields.io/badge/herdr-mod-D97757?style=flat-square&labelColor=1F1F22" alt="Herdr mod"></a>
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Linux%20%7C%20Windows-8E929A?style=flat-square&labelColor=1F1F22" alt="macOS, Linux and Windows">
  <a href="https://github.com/jibone/herdr-float-term/actions/workflows/macos.yml"><img src="https://img.shields.io/github/actions/workflow/status/jibone/herdr-float-term/macos.yml?branch=master&label=macOS&style=flat-square&labelColor=1F1F22" alt="Tests and quality checks on macOS"></a>
  <a href="https://github.com/jibone/herdr-float-term/actions/workflows/linux.yml"><img src="https://img.shields.io/github/actions/workflow/status/jibone/herdr-float-term/linux.yml?branch=master&label=Linux&style=flat-square&labelColor=1F1F22" alt="Tests and quality checks on Linux"></a>
  <img src="https://img.shields.io/badge/runs%20nothing-7FB77E?style=flat-square&labelColor=1F1F22" alt="Runs no programs">
</p>

<p align="center">
  <a href="#what-you-get">What you get</a> · <a href="#install">Install</a> · <a href="#develop">Develop</a> · <a href="#notes--trade-offs">Notes</a> · <a href="RECIPE.md">Recipe</a>
</p>

<br>

`cmd-shift-f` floats a terminal over the window. It opens in the folder of
the pane you're in, with the cursor already in it.
A slim bar above it says what shell it is and where; `−` puts it away, `↗`
shows the same shell as a tab, `✕` ends it. Press the key again and the
same shell comes back, scrollback and all.

## What you get

- **One key, a shell over your work** — `cmd-shift-f` starts a new shell in
  the focused pane's folder and floats it at 55% × 60% of the window. No
  click to start typing.
- **It never costs you your place** — the shell lives in its own tab at the
  end of the space, so putting the float away never ends it. `−` just hides
  the window; the next press brings the same shell back.
- **In, out, and back without the mouse** — `−` put away, `↗` show it as that
  tab (the shell carries on in the split), `✕` end it (its tab goes too).
- **Not tied to a layout** — it's an overlay opened by a key, not a block in
  a layout. It works on `main`, `terminals`, `win98` and your own layouts,
  and nothing in `layouts/` needs editing.
- **Runs nothing, reads nothing** — no shell helper, no CLI, no file, no
  network. The two mods only ask Herdr for tabs, terminals and an overlay.
- **Native** — the bar uses your theme's colors (`chrome`, `border`,
  `foreground`, `muted`), follows light and dark, and sits in a dialog like
  Herdr's own.

## Install

Requires the [Herdr app](https://herdr.dev) on macOS, Linux or Windows.

**The agent way** — tell your coding agent:

```
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/jibone/herdr-float-term
```

It reads `RECIPE.md` and every file first, tells you what the mod touches
(nothing: no programs, no files, no network), copies both mods into
`~/.config/herdr-app/mods/`, merges the key into
`~/.config/herdr-app/keys.json`, runs `herdr-app check` on both and tries it.

**By hand instead:**

```sh
rsync -a mods/ ~/.config/herdr-app/mods/
```

Then merge this repo's `keys.json` into `~/.config/herdr-app/keys.json`
under `global` — and check `cmd-shift-f` isn't already bound first:

```json
"cmd-shift-f": "mod.open:float-term"
```

Verify:

```sh
herdr-app check ~/.config/herdr-app/mods/float-term
herdr-app check ~/.config/herdr-app/mods/float-term-bar
```

Then press `cmd-shift-f`. That's the whole install: no layout file ships with
the mod, and no layout edit is needed.

**Updating:** run the same `rsync` again and restart nothing — saving into
the mods folder hot-reloads them.

## Develop

```sh
rsync -a --delete --exclude gpui-kit.d.ts --exclude herdr.d.ts \
  mods/float-term/ ~/.config/herdr-app/mods/float-term/
rsync -a --delete --exclude gpui-kit.d.ts --exclude herdr.d.ts \
  mods/float-term-bar/ ~/.config/herdr-app/mods/float-term-bar/
npm ci && npm test
herdr-app check ~/.config/herdr-app/mods/float-term
herdr-app check ~/.config/herdr-app/mods/float-term-bar
```

Copy the mods, don't symlink them: Herdr doesn't hot-reload a mod folder
that is a symlink. Saving into the installed copy hot-reloads it, so the
`rsync` above is enough.

`npm test` (Node 24 or newer) runs both mods' tests — the real `main.js`
over host stand-ins, with a fake clock for the 3-second terminal wait —
then the quality gate in `test/quality/`: eslint (size, complexity, the one
class per mod) and jscpd (no copied code). CI runs the same `npm test` on
Linux and macOS for every pull request and push to `master`.

[RECIPE.md](RECIPE.md) is the brief to build the mod from scratch;
[AGENTS.md](AGENTS.md) is for coding agents working in this repo.

## Repo layout

| Path | What |
|---|---|
| `mods/float-term/` | the driver: opens the shell and the dialog, remembers it in shared `"float-term"` |
| `mods/float-term-bar/` | the title bar drawn above the terminal: label, `−`, `↗`, `✕` |
| `keys.json` | the `cmd-shift-f` binding to merge by hand |
| `test/` | both mods' tests over host stand-ins (`test/mod/`), and the quality gate (`test/quality/`) |
| `tools/quality/` | the file list both quality checks read |
| `assets/src/preview.html` | the mockup `preview.png` is rendered from (headless Chrome, 880×540 at 1.591×) |
| `.github/workflows/` | CI: `npm test` on Linux and macOS |
| `RECIPE.md` | the brief to rebuild the mod from scratch |
| `AGENTS.md` | instructions for coding agents working in this repo |

## Notes & trade-offs

- **A dialog, not a window.** A `kind: "window"` overlay would look the same
  but its terminal waits for a click before it takes the keyboard. Only a
  dialog hands the keyboard over as it opens. The cost is the dialog's dim
  over the work behind it, and its modality: clicks beside the float don't
  reach the background.
- **`cmd-w` doesn't close the float.** While the float has the keyboard, the
  global `cmd-w` closes the tab behind it. `✕` in the bar (or clicking the
  tab and closing it) is the way to end the shell.
- **The shell is a real tab.** Putting the float away leaves a shell tab at
  the end of the space, marked by the space's tab list like any other. That's
  what lets the next press bring it back with its history.
- **One float per window.** The shell's address and the open window live in
  shared state, so a restart or a layout switch can't leave the key closing a
  window that isn't there.
- Shared the way the gallery documents — a public repo with `RECIPE.md`,
  `preview.png`, the `herdr-mod` topic and no `layouts/` folder — so it
  lists at [herdr.dev/mods](https://herdr.dev/mods).

## License

[MIT](LICENSE)
