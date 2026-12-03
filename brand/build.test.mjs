import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import jpeg from "jpeg-js";

const root = dirname(fileURLToPath(import.meta.url));
const slug = "test-app";
const app = { slug, title: "테스트", category: "교과" };
const flower = { slug, icon: "acorn", name: "도토리", petal: "F-BROWN" };
const scene = jpeg.encode({ width: 1200, height: 462, data: Buffer.alloc(1200 * 462 * 4, 180) }).data;

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "apptteul-brand-test-"));
  const deps = join(dir, "node_modules");
  symlinkSync(join(root, "node_modules"), deps, process.platform === "win32" ? "junction" : "dir");
  t.after(() => {
    unlinkSync(deps);
    rmSync(dir, { recursive: true, force: true });
  });
  for (const name of ["build.mjs", "lint.mjs", "parts", "fonts", "categories.json"]) {
    cpSync(join(root, name), join(dir, name), { recursive: true });
  }
  const json = (name, value) => writeFileSync(join(dir, name + ".json"), JSON.stringify(value));
  json("apps", [app]);
  json("flowers", [flower]);
  const photo = join(dir, "scenes", slug + ".jpg");
  function addCard() {
    mkdirSync(dirname(photo), { recursive: true });
    writeFileSync(photo, scene);
    json("og-cards", { [slug]: { subject: "교과", caption: ["관찰해요"] } });
  }
  function run(command, ...args) {
    const result = spawnSync(process.execPath, [join(dir, command + ".mjs"), ...args], { encoding: "utf8" });
    assert.ifError(result.error);
    return { status: result.status, log: result.stdout + result.stderr };
  }
  return { addCard, run, json, photo, out: join(dir, "out", slug) };
}

test("mode selection writes only the requested files", t => {
  const { addCard, run, out } = fixture(t);
  assert.equal(run("lint", "--icons-only", slug).status, 0);
  assert.equal(run("build", slug, "--icons-only").status, 0);
  const icons = readdirSync(out);
  assert.equal(icons.length, 9);
  assert.ok(icons.every(file => !file.startsWith("og")));
  for (const file of icons) writeFileSync(join(out, file), "preserve icon");
  addCard();
  assert.equal(run("lint", "--og-only", slug).status, 0);
  assert.equal(run("build", "--og-only", slug).status, 0);
  assert.equal(readdirSync(out).length, 11);
  for (const file of icons) assert.equal(readFileSync(join(out, file), "utf8"), "preserve icon");
  const og = join(out, "og-1200x630.png");
  writeFileSync(og, "preserve OG");
  assert.equal(run("build", "--icons-only", slug).status, 0);
  assert.equal(readFileSync(og, "utf8"), "preserve OG");
  assert.equal(run("build").status, 0);
  assert.equal(readFileSync(og).subarray(1, 4).toString(), "PNG");
});

test("invalid OG scenes fail lint and build before creating output", t => {
  const { addCard, run, photo, out } = fixture(t);
  addCard();
  const tooSmall = jpeg.encode({ width: 2, height: 2, data: Buffer.alloc(16) }).data;
  const clipped = scene.subarray(0, scene.length / 2);
  const damaged = Buffer.concat([clipped, Buffer.from([0xff, 0xd9])]);
  for (const bytes of [Buffer.from("not a JPEG"), scene.subarray(0, -2), clipped, damaged, tooSmall]) {
    writeFileSync(photo, bytes);
    for (const command of ["lint", "build"]) {
      const result = run(command, "--og-only", slug);
      assert.equal(result.status, 1, result.log);
      assert.match(result.log, /1200×462/);
    }
    assert.ok(!existsSync(out));
  }
});

test("CLI rejects unknown slugs, missing definitions and conflicting modes", t => {
  const { run, json } = fixture(t);
  for (const command of ["lint", "build"]) {
    const missing = run(command, "--icons-only", "missing");
    assert.equal(missing.status, 1);
    assert.match(missing.log, /등록되지 않은 slug/);
    assert.equal(run(command, "--icons-only", "--og-only", slug).status, 1);
  }
  for (const [file, value] of [["apps", app], ["flowers", flower]]) {
    json(file, []);
    for (const command of ["lint", "build"]) {
      const result = run(command, "--icons-only", slug);
      assert.equal(result.status, 1);
      assert.ok(result.log.includes(file + ".json"), result.log);
    }
    json(file, [value]);
  }
});
