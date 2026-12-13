// cmd-shift-f ("mod.open:float-term" in keys.json): a terminal floating over
// the window. This copy opens as a 2×2 frameless window, draws nothing, does
// its work once and closes itself; the float itself is a dialog holding
// float-term-bar on top of the terminal. A dialog, because only a dialog hands
// its terminal the keyboard when it opens (see the note in main's overlay call).
//
// Shared "float-term": { terminal, overlay, open } — the shell, its window and
// whether the window is on screen (float-term-bar sets `open` when it starts and
// clears it when its window goes, so a restart or a layout switch can't leave
// the key closing a window that isn't there).

import { View, div } from "gpui-kit";
import { checking, closeOverlay, focused, openOverlay, panes, props, run, setShared, shared, spaces, terminals } from "herdr";

const KEY = "float-term";
const BAR = "float-term-bar";
// A share of the window: wide enough for a real command line, small enough to
// leave the work behind it in sight.
const WIDTH = 0.55;
const HEIGHT = 0.6;
// How long a new tab's terminal may take to appear (core round trip).
const FOUND_MS = 3000;
const POLL_MS = 50;
// A shell draws its prompt a moment after it starts.
const SETTLE_MS = 400;

function state() {
  return shared(KEY) ?? {};
}

function alive(address) {
  return !!address && terminals().some((t) => t.address === address);
}

export default class FloatTerm extends View {
  init(_props, cx) {
    if (checking()) return;
    cx.spawn(async (cx) => {
      await this.toggle(cx);
    });
  }

  // The launcher window itself shows nothing.
  render() {
    return div();
  }

  async toggle(cx) {
    const self = props()?.overlay ?? null;
    const st = state();
    if (st.overlay && st.open) {
      // Put it away: the window goes, the shell stays in its tab.
      closeOverlay(st.overlay);
      setShared(KEY, { terminal: st.terminal ?? null, overlay: null, open: false });
      if (self) closeOverlay(self);
      return;
    }
    const terminal = alive(st.terminal) ? st.terminal : await this.start(cx);
    if (!terminal) {
      if (self) closeOverlay(self);
      return;
    }
    // A dialog, not a window: only a dialog hands its terminal the keyboard
    // when it opens (a window's terminal waits for a click). It still floats
    // over the work and keeps out of the tab list.
    const overlay = openOverlay({
      kind: "dialog",
      modal: true,
      width: WIDTH,
      height: HEIGHT,
      layout: {
        type: "column",
        children: [
          { type: "block", size: { px: 32 }, content: { mod: BAR, props: { terminal } } },
          { type: "block", content: { terminal } },
        ],
      },
    });
    setShared(KEY, { terminal, overlay, open: true });
    if (self) closeOverlay(self);
  }

  // A new tab whose terminal the float shows: focus false keeps the shown tab,
  // so the new shell never flashes into the split before it floats.
  async start(cx) {
    const before = new Set(terminals().map((t) => t.address));
    const folder = panes().find((p) => p.focused)?.cwd ?? focused()?.cwd ?? spaces().find((s) => s.active)?.folder ?? null;
    run("tab.new", folder ? { focus: false, folder } : { focus: false });
    const until = Date.now() + FOUND_MS;
    while (Date.now() < until) {
      await cx.sleep(POLL_MS);
      const added = terminals().filter((t) => !before.has(t.address));
      if (added.length) {
        // Let the shell get to its prompt before the dialog opens over it.
        await cx.sleep(SETTLE_MS);
        return added[added.length - 1].address;
      }
    }
    return null;
  }
}
