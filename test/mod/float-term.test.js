import "../stubs/hooks.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeCx, host, resetHost, settle, shared } from "../stubs/host.mjs";

const { default: FloatTerm } = await import("../../mods/float-term/main.js");

const KEY = "float-term";
const shell = (address) => ({ address, name: "shell", program: { name: "Shell" } });

// One press of the key: a fresh launcher copy, its init run to the end.
async function press(setup = {}) {
  resetHost();
  Object.assign(host, setup);
  const cx = fakeCx();
  const view = new FloatTerm();
  view.init(host.props, cx);
  await settle(cx);
  return { cx, view };
}

test("the first press floats a new shell from the focused pane's folder", async () => {
  await press({ props: { overlay: "launcher-1" }, newTerminals: ["t42"] });

  assert.deepEqual(host.ran, [["tab.new", { focus: false, folder: "/work/app" }]]);
  assert.equal(host.overlays.length, 1);
  const [overlay] = host.overlays;
  assert.equal(overlay.kind, "dialog");
  assert.equal(overlay.modal, true);
  assert.equal(overlay.width, 0.55);
  assert.equal(overlay.height, 0.6);
  assert.deepEqual(overlay.layout, {
    type: "column",
    children: [
      { type: "block", size: { px: 32 }, content: { mod: "float-term-bar", props: { terminal: "t42" } } },
      { type: "block", content: { terminal: "t42" } },
    ],
  });
  assert.deepEqual(shared(KEY), { terminal: "t42", overlay: "overlay-1", open: true });
  assert.deepEqual(host.closedOverlays, ["launcher-1"]);
});

test("the same key puts it away and keeps the shell", async () => {
  await press({
    props: { overlay: "launcher-2" },
    terminals: [shell("t42")],
    shared: { [KEY]: { terminal: "t42", overlay: "overlay-1", open: true } },
  });

  assert.deepEqual(host.ran, []);
  assert.deepEqual(host.overlays, []);
  assert.deepEqual(host.closedOverlays, ["overlay-1", "launcher-2"]);
  assert.deepEqual(shared(KEY), { terminal: "t42", overlay: null, open: false });
});

test("pressing again brings the same live shell back", async () => {
  await press({
    props: { overlay: "launcher-3" },
    terminals: [shell("t42")],
    shared: { [KEY]: { terminal: "t42", overlay: null, open: false } },
  });

  assert.deepEqual(host.ran, []);
  assert.equal(host.overlays[0].layout.children[1].content.terminal, "t42");
  assert.deepEqual(shared(KEY), { terminal: "t42", overlay: "overlay-1", open: true });
  assert.deepEqual(host.closedOverlays, ["launcher-3"]);
});

test("a shell that ended is replaced", async () => {
  await press({
    props: { overlay: "launcher-4" },
    newTerminals: ["t50"],
    shared: { [KEY]: { terminal: "t9", overlay: null, open: false } },
  });

  assert.deepEqual(host.ran, [["tab.new", { focus: false, folder: "/work/app" }]]);
  assert.deepEqual(shared(KEY), { terminal: "t50", overlay: "overlay-1", open: true });
});

test("a terminal that never appears closes the launcher and floats nothing", async () => {
  const { cx } = await press({ props: { overlay: "launcher-5" } });

  assert.equal(cx.slept, 3000);
  assert.deepEqual(host.overlays, []);
  assert.deepEqual(host.closedOverlays, ["launcher-5"]);
  assert.equal(shared(KEY), null);
});

test("the new tab starts in the focused pane before the space", async () => {
  await press({
    props: { overlay: "launcher-6" },
    newTerminals: ["t42"],
    focused: { cwd: "/elsewhere" },
    panes: [{ tab: "tab-1", terminal: "t1", cwd: "/work/repo", focused: true }],
    spaces: [{ id: "s1", active: true, folder: "/work" }],
  });

  assert.deepEqual(host.ran[0], ["tab.new", { focus: false, folder: "/work/repo" }]);
});

test("with no pane or folder it starts where the shell starts", async () => {
  await press({
    props: { overlay: "launcher-7" },
    newTerminals: ["t42"],
    focused: null,
    spaces: [],
  });

  assert.deepEqual(host.ran[0], ["tab.new", { focus: false }]);
});
