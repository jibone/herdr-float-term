// The floating terminal's title bar (float-term opens the dialog with this on
// top of the terminal block). What shell it is and where, then − to put it
// away (the shell keeps running in its tab), ↗ to show it as its tab, ✕ to
// end it. The dialog hands the terminal the keyboard; the bar only draws.
// Props: { terminal, overlay? } (the overlay id also lives in shared "float-term").

import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { closeOverlay, home, panes, props, run, setShared, shared, terminals, theme } from "herdr";

const KEY = "float-term";

function short(path) {
  const h = home();
  return h && path.startsWith(h) ? `~${path.slice(h.length)}` : path;
}

export default class FloatTermBar extends View {
  init(_props, cx) {
    // A title bar has nothing to watch: panes() and terminals() re-render it.
    // While this copy lives, the window is on screen (see float-term).
    const st = shared(KEY) ?? {};
    setShared(KEY, { ...st, terminal: props()?.terminal ?? st.terminal ?? null, overlay: props()?.overlay ?? st.overlay ?? null, open: true });
  }

  close() {
    // The window went (minimised, the shell ended, a layout switch): forget
    // it, keep the shell's address for the next press. A newer window that
    // already took the key's place is left alone.
    const st = shared(KEY) ?? {};
    const mine = this.overlay();
    if (mine && st.overlay && st.overlay !== mine) return;
    setShared(KEY, { ...st, overlay: null, open: false });
  }

  overlay() {
    return props()?.overlay ?? shared(KEY)?.overlay ?? null;
  }

  pane() {
    return panes().find((p) => p.terminal === props()?.terminal) ?? null;
  }

  button(t, id, label, onClick, color) {
    return div()
      .id(id)
      .w(22)
      .h(22)
      .flex_none()
      .flex()
      .items_center()
      .justify_center()
      .rounded(4)
      .text_color(color ?? t.muted)
      .cursor_pointer()
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click(onClick)
      .child(label);
  }

  render() {
    const t = theme();
    const { terminal } = props() ?? {};
    const p = this.pane();
    const term = terminals().find((q) => q.address === terminal);
    const where = p?.cwd ? short(p.cwd) : "";
    const label = p?.name || where || p?.title || term?.name || "terminal";
    const overlay = this.overlay();
    return h_flex()
      .size_full()
      .px(10)
      .gap(8)
      .items_center()
      .bg(t.chrome)
      .border_b(1)
      .border_color(t.border)
      .text_size(12)
      .when(!!term?.program?.name, (el) =>
        el.child(div().flex_none().text_color(t.dim).child(term?.program?.name ?? "")),
      )
      .child(div().flex_1().truncate().font_medium().text_color(t.foreground).child(label))
      .when(!!p?.name && !!where, (el) => el.child(div().flex_none().truncate().text_color(t.dim).child(where)))
      // − minimise: the window closes, the shell stays in its tab.
      .child(this.button(t, "float-term-min", "−", () => overlay && closeOverlay(overlay)))
      // ↗ the same shell as a tab, in the split.
      .when(!!p?.tab, (el) =>
        el.child(
          this.button(t, "float-term-tab", "↗", () => {
            if (p?.tab) run("tab.select", { id: p.tab });
            if (overlay) closeOverlay(overlay);
          }),
        ),
      )
      // ✕ end it: its tab goes with the shell.
      .when(!!p?.tab, (el) =>
        el.child(
          this.button(
            t,
            "float-term-close",
            "✕",
            () => {
              if (p?.tab) run("tab.close", { id: p.tab, confirmed: true });
              if (overlay) closeOverlay(overlay);
            },
            t.muted,
          ),
        ),
      );
  }
}
