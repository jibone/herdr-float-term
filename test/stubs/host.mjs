// The host stand-in: enough of herdr, gpui-kit and gpui-base for both mods to
// run for real. The window's live data is plain arrays the test sets, every
// host call is recorded, and the drawn elements are plain trees.

const NODE = Symbol("node");
const HOME = "/Users/ana";
const CLOCK_START = 1_700_000_000_000;

// The mods time themselves with Date.now (setTimeout is not available), so the
// clock moves only when a test or cx.sleep advances it: a poll that finds
// nothing spends no real time.
const clock = { now: CLOCK_START };
Date.now = () => clock.now;

export const advance = (ms) => {
  clock.now += ms;
};

const fresh = () => ({
  checking: false,
  props: null,
  home: HOME,
  focused: { cwd: "/work/app" },
  spaces: [{ id: "s1", active: true, folder: "/work" }],
  panes: [],
  terminals: [],
  // The terminals a tab.new makes, in order; leave it empty for one that
  // never appears before the driver gives up.
  newTerminals: [],
  shared: {},
  overlays: [],
  closedOverlays: [],
  ran: [],
});
export const host = fresh();
export const resetHost = () => {
  Object.assign(host, fresh());
  clock.now = CLOCK_START;
};

const isElement = (x) => typeof x === "function" && x[NODE] != null;
export const nodeOf = (drawn) => drawn[NODE];

function element(kind, args = []) {
  const node = { kind, args, calls: [], children: [] };
  const self = new Proxy(function stub() {}, {
    get(_target, key) {
      if (key === NODE) return node;
      return (...given) => {
        if (key === "when") return given[0] ? given[1](self) : self;
        if (key === "child") node.children.push(isElement(given[0]) ? given[0][NODE] : given[0]);
        else if (key === "children") {
          if (!Array.isArray(given[0])) throw new Error("children wants an array");
          node.children.push(...given[0].map((c) => (isElement(c) ? c[NODE] : c)));
        } else node.calls.push([key, given]);
        return self;
      };
    },
  });
  return self;
}

// gpui-kit
export function View() {}
export const div = () => element("div");

// gpui-base
export const h_flex = () => element("h_flex");

// herdr
export const checking = () => host.checking;
export const props = () => host.props;
export const home = () => host.home;
export const focused = () => host.focused;
export const spaces = () => host.spaces;
export const panes = () => host.panes;
export const terminals = () => host.terminals;
export const theme = () => new Proxy({}, { get: (_t, key) => (typeof key === "string" ? `theme.${key}` : undefined) });

export const shared = (key) => (key in host.shared ? host.shared[key] : null);
export const setShared = (key, value) => {
  host.shared[key] = value;
};

export function openOverlay(options) {
  const id = `overlay-${host.overlays.length + 1}`;
  host.overlays.push({ id, ...options });
  return id;
}

export function closeOverlay(id) {
  if (id) host.closedOverlays.push(id);
}

export function run(name, args) {
  host.ran.push([name, args]);
  if (name !== "tab.new" || !host.newTerminals.length) return;
  const address = host.newTerminals.shift();
  host.terminals.push({ address, name: "shell", program: { name: "Shell" } });
  host.panes.push({ tab: `tab-${address}`, terminal: address, cwd: args?.folder ?? host.focused?.cwd ?? null });
}

export function fakeCx() {
  const cx = { notified: 0, slept: 0 };
  cx.spawn = (task) => {
    cx.promise = task(cx);
    return cx.promise;
  };
  cx.sleep = (ms) => {
    advance(ms);
    cx.slept += ms;
    return Promise.resolve();
  };
  cx.notify = () => {
    cx.notified += 1;
  };
  return cx;
}

// Lets a spawned chain run to its end.
export async function settle(cx) {
  if (cx?.promise) await cx.promise;
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

// Reading what was drawn.
export function byId(node, id) {
  if (node == null || typeof node !== "object") return null;
  if (node.calls.some(([name, [value]]) => name === "id" && value === id)) return node;
  for (const child of node.children) {
    const found = byId(child, id);
    if (found) return found;
  }
  return null;
}

export function texts(node) {
  if (typeof node === "string") return [node];
  if (node == null || typeof node !== "object") return [];
  return [...node.children.flatMap(texts)];
}

export function click(node, ...args) {
  const [, [handler]] = node.calls.find(([name]) => name === "on_click");
  return handler(...args);
}
