import "../stubs/hooks.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { byId, click, fakeCx, host, nodeOf, resetHost, shared, setShared, texts } from "../stubs/host.mjs";

const { default: FloatTermBar } = await import("../../mods/float-term-bar/main.js");

const KEY = "float-term";
const SHELL = { address: "t42", name: "shell", program: { name: "Shell" } };

// The bar as the dialog opens it: props carry only the terminal, and the
// overlay id comes from shared state.
function start(setup = {}) {
  resetHost();
  Object.assign(host, {
    props: { terminal: "t42" },
    shared: { [KEY]: { terminal: "t42", overlay: "overlay-1", open: true } },
    panes: [{ tab: "tab-1", terminal: "t42", cwd: "/Users/ana/Projects/app" }],
    terminals: [SHELL],
    ...setup,
  });
  const cx = fakeCx();
  const view = new FloatTermBar();
  view.init(host.props, cx);
  return { cx, view, draw: () => nodeOf(view.render(cx)) };
}

test("the bar says what the shell is and where", () => {
  const { draw } = start();
  assert.deepEqual(texts(draw()), ["Shell", "~/Projects/app", "−", "↗", "✕"]);
});

test("a named pane shows its name and keeps the folder beside it", () => {
  const { draw } = start({ panes: [{ tab: "tab-1", terminal: "t42", name: "build", cwd: "/Users/ana/Projects/app" }] });
  assert.deepEqual(texts(draw()), ["Shell", "build", "~/Projects/app", "−", "↗", "✕"]);
});

test("− puts the shell away and leaves it running", () => {
  const { cx, draw } = start();
  click(byId(draw(), "float-term-min"), {}, cx);
  assert.deepEqual(host.ran, []);
  assert.deepEqual(host.closedOverlays, ["overlay-1"]);
});

test("↗ shows the same shell as its tab", () => {
  const { cx, draw } = start();
  click(byId(draw(), "float-term-tab"), {}, cx);
  assert.deepEqual(host.ran, [["tab.select", { id: "tab-1" }]]);
  assert.deepEqual(host.closedOverlays, ["overlay-1"]);
});

test("✕ ends the shell's tab, then the float", () => {
  const { cx, draw } = start();
  click(byId(draw(), "float-term-close"), {}, cx);
  assert.deepEqual(host.ran, [["tab.close", { id: "tab-1", confirmed: true }]]);
  assert.deepEqual(host.closedOverlays, ["overlay-1"]);
});

test("a shell with no pane keeps the put-away button", () => {
  const { draw } = start({ panes: [] });
  const drawn = draw();
  assert.deepEqual(texts(drawn), ["Shell", "shell", "−"]);
  assert.equal(byId(drawn, "float-term-tab"), null);
  assert.equal(byId(drawn, "float-term-close"), null);
});

test("init records that the window is on screen", () => {
  start({ props: { terminal: "t42" }, shared: {} });
  assert.deepEqual(shared(KEY), { terminal: "t42", overlay: null, open: true });
});

test("close forgets the window, unless a newer one took its place", () => {
  const first = start();
  first.view.close();
  assert.deepEqual(shared(KEY), { terminal: "t42", overlay: null, open: false });

  const second = start({ props: { terminal: "t42", overlay: "overlay-1" } });
  setShared(KEY, { terminal: "t42", overlay: "overlay-2", open: true });
  second.view.close();
  assert.deepEqual(shared(KEY), { terminal: "t42", overlay: "overlay-2", open: true });
});
