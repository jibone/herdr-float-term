import { test } from "node:test";
import assert from "node:assert/strict";
import { ESLint } from "eslint";
import { codeFiles, ROOT } from "../../tools/quality/files.mjs";
import { tool } from "./kit.mjs";

const DRIVER = "mods/float-term";
const BAR = "mods/float-term-bar";
const VIEW = `${DRIVER}/main.js`;
const BAR_VIEW = `${BAR}/main.js`;
const LIB = `${DRIVER}/probe.js`;
const BAR_LIB = `${BAR}/probe.js`;

const eslint = new ESLint({ cwd: ROOT });

async function rulesFor(path, source) {
  const [result] = await eslint.lintText(source, { filePath: path });
  return result.messages.map((m) => m.ruleId);
}

const methods = (count) => Array.from({ length: count }, (_, i) => `  m${i}() { return ${i}; }\n`).join("");

test("eslint passes on the whole repo", () => {
  const run = tool("eslint", ["."]);
  assert.equal(run.status, 0, `${run.stdout}${run.stderr}`);
});

test("eslint sees every javascript file the quality checks see", () => {
  const run = tool("eslint", ["--format", "json", "."]);
  const linted = JSON.parse(run.stdout).map((r) => r.filePath.slice(ROOT.length + 1)).sort();
  const sources = codeFiles().map((f) => f.path).sort();
  assert.deepEqual(linted, sources);
});

test("an eslint-disable comment does not switch a rule off", async () => {
  assert.ok((await rulesFor(LIB, "/* eslint-disable */\nvar x = 1;\nexport { x };\n")).includes("no-var"));
});

test("a class outside the view is refused", async () => {
  assert.ok((await rulesFor(LIB, "export class A {}\n")).includes("no-restricted-syntax"));
  assert.ok((await rulesFor(LIB, "export const A = class {};\n")).includes("no-restricted-syntax"));
});

test("this outside the view is refused", async () => {
  assert.ok((await rulesFor(LIB, "export function f() { return this; }\n")).includes("no-restricted-syntax"));
});

test("each view is the one class in its file, with a bounded number of methods", async () => {
  for (const path of [VIEW, BAR_VIEW]) {
    assert.deepEqual(await rulesFor(path, `export default class V {\n${methods(8)}\n}\n`), [], path);
    assert.ok((await rulesFor(path, `export default class V {\n${methods(9)}\n}\n`)).includes("no-restricted-syntax"), path);
  }
  assert.ok((await rulesFor(VIEW, "export default class V {}\nexport class W {}\n")).includes("max-classes-per-file"));
});

test("functions in the mods stay short and simple", async () => {
  const long = `export function f(a) {\n${Array.from({ length: 61 }, (_, i) => `  a.push(${i});`).join("\n")}\n}\n`;
  for (const path of [LIB, BAR_LIB]) {
    assert.ok((await rulesFor(path, long)).includes("max-lines-per-function"), path);
    assert.ok((await rulesFor(path, "export const f = (a, b, c, d, e, g) => a + b + c + d + e + g;\n")).includes("max-params"), path);
    assert.ok((await rulesFor(path, "export const f = (a) => (a ? 1 : a === 0 ? 2 : 3);\n")).includes("no-nested-ternary"), path);
  }
});
