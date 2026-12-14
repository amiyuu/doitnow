const test = require("node:test");
const assert = require("node:assert");
const Doit = require("../../logic.js");
const { at, NOW, FIXTURE } = require("../fixture.cjs");

test("computeStats: AC-15b", () => {
  assert.deepStrictEqual(Doit.computeStats(FIXTURE, NOW),
    { thisWeek: 3, total: 4, streak: 3, tough: 2, finished: 1, topSteps: [["ファイルを開く", 2]] });
});
test("routines: 番号つきは次の番号", () => {
  const r = Doit.routines(FIXTURE, new Set()).find(x => x.title === "英語レポート");
  assert.strictEqual(r.next, "英語レポート4");
});
test("routines: 候補から外した課題名は出ない", () => {
  assert.ok(!Doit.routines(FIXTURE, new Set(["古い課題"])).some(x => x.title === "古い課題"));
});
test("storageKey: beta は分ける", () => {
  assert.strictEqual(Doit.storageKey("tasks", "/doitnow/"), "tasks");
  assert.strictEqual(Doit.storageKey("tasks", "/doitnow/beta/"), "beta-tasks");
});
test("pickNext: 締め切りが近い順", () => {
  const w = [{ id: "x", yaranakyaAt: 0, deadline: at(20, 23) }, { id: "y", yaranakyaAt: 0, deadline: at(16, 23) }];
  assert.strictEqual(Doit.pickNext(w, NOW).id, "y");
});
test("pickNext: 今取り掛かれる課題を先に、なければ全体の1位", () => {
  const w = [{ id: "later", yaranakyaAt: 0, startableAt: NOW + 3600000, deadline: at(15, 23) }, { id: "now", yaranakyaAt: 0, startableAt: NOW - 1 }];
  assert.strictEqual(Doit.pickNext(w, NOW).id, "now");
  assert.strictEqual(Doit.pickNext([w[0]], NOW).id, "later");
  assert.strictEqual(Doit.pickNext([], NOW), null);
});
