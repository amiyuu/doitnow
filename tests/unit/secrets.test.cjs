const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "../..");
const FILES = ["index.html", "logic.js", "manifest.webmanifest"].filter(f => fs.existsSync(path.join(ROOT, f)));
const SECRET = /(api[_-]?key|secret|password|token)\s*[:=]|sk-[A-Za-z0-9]{10,}|AIza[0-9A-Za-z_-]{20,}/i;

test("secrets: AC-90a 公開ファイルに鍵がない", () => {
  assert.ok(FILES.includes("index.html"));
  for (const f of FILES) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, f), "utf8"), SECRET, f);
});
