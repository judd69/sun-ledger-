import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { CORE, ASSETS, MODULES, STYLES, bundleJs, bundleCss } from "../scripts/build.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

test("all manifest files exist", () => {
  for (const f of [...CORE, ...ASSETS, ...MODULES, ...STYLES, "index.html", "README.md", "LICENSE"]) {
    assert.ok(existsSync(join(root, f)), f);
  }
});

test("core modules obey the inline contract (top-level exports, single-line imports)", () => {
  for (const f of [...CORE, ...ASSETS]) {
    const src = read(f);
    for (const line of src.split("\n")) {
      if (line.startsWith("export")) assert.match(line, /^export\s+(function|const|var)\s/, `${f}: ${line}`);
      if (line.startsWith("import")) assert.match(line, /^import\s+.*from\s+".*";$/, `${f}: ${line}`);
    }
  }
});

test("dist is fresh and self-contained", () => {
  assert.equal(read("dist/app.js"), bundleJs());
  assert.equal(read("dist/styles.css"), bundleCss());
  const js = read("dist/app.js");
  assert.ok(!/^import\s/m.test(js) && !/^export\s/m.test(js));
});

test("index wires dist assets and key sections", () => {
  const html = read("index.html");
  for (const needle of ["dist/styles.css", "dist/app.js", 'id="ledger"', 'id="portfolio"', 'id="quote"', 'id="pricing"', 'id="faq"', "Rooftop Solar Intelligence"]) {
    assert.ok(html.includes(needle), needle);
  }
});

test("honest-claims guardrails: no first-in-India, no guaranteed savings, no copy-pitch", () => {
  const files = ["index.html", "README.md", ...CORE, ...MODULES];
  const banned = [/india'?s first/i, /first in india/i, /guaranteed savings/i, /guarantee[sd]? (you|your) (savings|payback)/i,
    /copy (the|this) pitch/i, /20,000 users/i, /free forever/i, /zero electricity bill guaranteed/i];
  for (const f of files) {
    const src = read(f);
    for (const re of banned) assert.ok(!re.test(src), `${f} matches ${re}`);
  }
});

test("demo data is labelled fictional and hero image is honestly captioned", () => {
  const html = read("index.html");
  assert.match(html, /fictional/i);
  assert.match(html, /AI-generated illustration, labelled as such/);
});

test("sources are linked on the page bundle", () => {
  const js = read("dist/app.js");
  for (const host of ["pv-magazine.com", "solarsquare.in", "freyrenergy.com"]) assert.ok(js.includes(host), host);
});

test("reduced-motion and responsive rules exist", () => {
  const css = read("dist/styles.css");
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /max-width:560px/);
  assert.match(css, /max-width:980px/);
});

test("no external runtime dependencies declared", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});
