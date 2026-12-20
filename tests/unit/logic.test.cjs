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

test("isValidLink: http/https だけ", () => {
  assert.strictEqual(Doit.isValidLink("https://classroom.google.com/c/1"), true);
  assert.strictEqual(Doit.isValidLink(" http://example.com "), true);
  assert.strictEqual(Doit.isValidLink("javascript:alert(1)"), false);
  assert.strictEqual(Doit.isValidLink("classroom.google.com"), false);
  assert.strictEqual(Doit.isValidLink(""), false);
});
test("makeTask: 課題名だけで作れ、不正なリンクは捨てる", () => {
  const t = Doit.makeTask({ title: "英語", link: "ftp://x", now: 1 });
  assert.strictEqual(t.title, "英語");
  assert.strictEqual(t.link, null);
  assert.strictEqual(t.firstStep, null);
  assert.strictEqual(t.yaranakyaAt, 1);
  assert.strictEqual(t.startableAt, 1);
  assert.strictEqual(t.chakushuAt, null);
  assert.strictEqual(t.lookedAt, null);
  assert.ok(t.id);
  assert.strictEqual(Doit.makeTask({ title: "英語", link: " https://a.example ", now: 1 }).link, "https://a.example");
});

test("parseBulk: 1行1件、空行は数えない", () => {
  assert.deepStrictEqual(Doit.parseBulk("英語\n\n統計\nフォーム"), ["英語", "統計", "フォーム"]);
});
test("parseBulk: Review Focus 2 行頭の記号と全角空白だけの行を除く", () => {
  assert.deepStrictEqual(Doit.parseBulk("・英語\n- [ ] 統計\n　\n□フォーム\r\n"), ["英語", "統計", "フォーム"]);
  assert.deepStrictEqual(Doit.parseBulk("- [x] 済み\n* 箇条\n■ 四角"), ["済み", "箇条", "四角"]);
});

test("readAddParams: 課題名とリンクを読む", () => {
  assert.deepStrictEqual(Doit.readAddParams("?add=%E8%8B%B1%E8%AA%9E&link=https%3A%2F%2Fexample.com"), { title: "英語", link: "https://example.com" });
  assert.deepStrictEqual(Doit.readAddParams("?add=%20英語%20"), { title: "英語", link: null });
  assert.strictEqual(Doit.readAddParams(""), null);
});
test("readAddParams: Review Focus 3 課題名がない・危ないリンク", () => {
  assert.strictEqual(Doit.readAddParams("?link=https://example.com"), null);
  assert.deepStrictEqual(Doit.readAddParams("?add=英語&link=javascript:alert(1)"), { title: "英語", link: null });
});

test("readNowParams: ?now= の課題名とリンクを読む（今やる）", () => {
  assert.deepStrictEqual(Doit.readNowParams("?now=%E8%8B%B1%E8%AA%9E&link=https%3A%2F%2Fexample.com"), { title: "英語", link: "https://example.com" });
  assert.deepStrictEqual(Doit.readNowParams("?now=%20英語%20"), { title: "英語", link: null });
  assert.strictEqual(Doit.readNowParams("?add=英語"), null);
  assert.strictEqual(Doit.readNowParams("?now=&link=https://example.com"), null);
  assert.deepStrictEqual(Doit.readNowParams("?now=英語&link=javascript:alert(1)"), { title: "英語", link: null });
});

test("normTitle: 前後の空白と語尾の句点を取る", () => {
  assert.strictEqual(Doit.normTitle("英語レポート。"), "英語レポート");
  assert.strictEqual(Doit.normTitle("\u3000英語 "), "英語");
  assert.strictEqual(Doit.normTitle("英語。。"), "英語");
});
test("isCancelWord: キャンセル・やめる・なし だけなら止める", () => {
  assert.strictEqual(Doit.isCancelWord("キャンセル"), true);
  assert.strictEqual(Doit.isCancelWord("やめる。"), true);
  assert.strictEqual(Doit.isCancelWord(" なし "), true);
  assert.strictEqual(Doit.isCancelWord("英語"), false);
  assert.strictEqual(Doit.isCancelWord("やめる課題"), false);
});
test("findWaitingSame: まだ始めていない同じ名前の課題（先に放り込んだほう）", () => {
  const tasks = [
    { id: "a", title: "英語レポート", chakushuAt: 5, yaranakyaAt: 1 },
    { id: "b", title: "英語レポート", chakushuAt: null, yaranakyaAt: 3 },
    { id: "c", title: "英語レポート", chakushuAt: null, yaranakyaAt: 2 },
    { id: "d", title: "英語レポート3", chakushuAt: null, yaranakyaAt: 0 },
  ];
  assert.strictEqual(Doit.findWaitingSame(tasks, "英語レポート。").id, "c");
  assert.strictEqual(Doit.findWaitingSame(tasks, "英語レポート4"), null);
  assert.strictEqual(Doit.findWaitingSame([], "英語"), null);
});
test("readAddParams / readNowParams: 語尾の句点を取る", () => {
  assert.strictEqual(Doit.readAddParams("?add=" + encodeURIComponent("英語。")).title, "英語");
  assert.strictEqual(Doit.readNowParams("?now=" + encodeURIComponent("英語。")).title, "英語");
});

test("previousFor: 同じ課題名の、空でない一番新しいリンクと一手", () => {
  const tasks = [
    { title: "英語3", link: "https://a", firstStep: null, yaranakyaAt: 2 },
    { title: "英語2", link: "https://old", firstStep: "ファイルを開く", yaranakyaAt: 1 },
    { title: "統計", link: "https://s", firstStep: "x", yaranakyaAt: 3 },
  ];
  assert.deepStrictEqual(Doit.previousFor(tasks, "英語4"), { link: "https://a", firstStep: "ファイルを開く" });
  assert.deepStrictEqual(Doit.previousFor(tasks, "国語"), { link: null, firstStep: null });
});

test("confirmStart: まだ始めていないときだけ時刻を入れる", () => {
  assert.strictEqual(Doit.confirmStart({ chakushuAt: null }, 5).chakushuAt, 5);
  assert.strictEqual(Doit.confirmStart({ chakushuAt: 3 }, 5).chakushuAt, 3);
});

const empty = () => ({ tasks: [], stepTemplates: ["ファイルを開く"], hiddenRoutines: [] });
test("importData: AC-11b 二回読み込んでも二重にならない", () => {
  const text = Doit.exportData({ tasks: FIXTURE, stepTemplates: ["ファイルを開く", "自分の一手"], hiddenRoutines: ["古い課題"] });
  const once = Doit.importData(text, empty());
  assert.strictEqual(once.tasks.length, FIXTURE.length);
  assert.strictEqual(once.added, FIXTURE.length);
  assert.deepStrictEqual(once.stepTemplates, ["ファイルを開く", "自分の一手"]);
  assert.deepStrictEqual(once.hiddenRoutines, ["古い課題"]);
  const twice = Doit.importData(text, once);
  assert.strictEqual(twice.tasks.length, FIXTURE.length);
  assert.strictEqual(twice.added, 0);
});
test("importData: 今ある課題は上書きしない・テンプレは10個まで", () => {
  const cur = { tasks: [{ id: "A", title: "今の版" }], stepTemplates: ["a", "b", "c", "d", "e", "f", "g", "h"], hiddenRoutines: [] };
  const text = Doit.exportData({ tasks: [{ id: "A", title: "古い版" }], stepTemplates: ["x", "y", "z"], hiddenRoutines: [] });
  const r = Doit.importData(text, cur);
  assert.strictEqual(r.tasks.find(t => t.id === "A").title, "今の版");
  assert.strictEqual(r.stepTemplates.length, 10);
});
test("importData: AC-11c 形が違えば throw し、今の記録は変わらない", () => {
  const cur = empty();
  const snapshot = JSON.stringify(cur);
  for (const bad of ["メモの文章", '{"app":"other"}', '{"app":"doitnow","tasks":"x"}', '{"app":"doitnow","tasks":[{"title":"idなし"}]}']) {
    assert.throws(() => Doit.importData(bad, cur), /invalid/, bad);
  }
  assert.strictEqual(JSON.stringify(cur), snapshot);
});

test("importData: Final 1 型の違う課題は受け付けない", () => {
  for (const bad of ['{"app":"doitnow","tasks":[{"id":"b","title":123}]}', '{"app":"doitnow","tasks":[{"id":5,"title":"x"}]}', '{"app":"doitnow","tasks":[{"id":"b","title":"x","chakushuAt":"昨日"}]}']) {
    assert.throws(() => Doit.importData(bad, empty()), /invalid/, bad);
  }
  const r = Doit.importData('{"app":"doitnow","tasks":[],"stepTemplates":["ok",3,null],"hiddenRoutines":[{},"h"]}', empty());
  assert.deepStrictEqual(r.stepTemplates, ["ファイルを開く", "ok"]);
  assert.deepStrictEqual(r.hiddenRoutines, ["h"]);
});
test("importData: Final 2 危ないリンクは捨てる", () => {
  const r = Doit.importData('{"app":"doitnow","tasks":[{"id":"b","title":"x","link":"javascript:alert(1)"},{"id":"c","title":"y","link":"https://ok.example"}]}', empty());
  assert.strictEqual(r.tasks.find(t => t.id === "b").link, null);
  assert.strictEqual(r.tasks.find(t => t.id === "c").link, "https://ok.example");
});

const DAY = 86400000;
test("needsBackup: AC-11d 7日たったら書き出しを勧める", () => {
  const now = Date.UTC(2026, 11, 15, 3);
  const t = (ago) => ({ id: "x" + ago, title: "x", yaranakyaAt: now - ago * DAY });
  assert.strictEqual(Doit.needsBackup([], null, now), false, "課題がなければ勧めない");
  assert.strictEqual(Doit.needsBackup([t(3)], null, now), false, "書き出し前でも、課題が新しければ勧めない");
  assert.strictEqual(Doit.needsBackup([t(3), t(7)], null, now), true, "書き出し前で、7日前の課題がある");
  assert.strictEqual(Doit.needsBackup([t(10)], now - 6 * DAY, now), false, "6日前に書き出した");
  assert.strictEqual(Doit.needsBackup([t(10)], now - 7 * DAY, now), true, "7日前に書き出した");
  assert.strictEqual(Doit.needsBackup([t(10)], "壊れた値", now), true, "保存値が壊れていたら書き出し前と同じ");
});

test("listText: AC-16c 1行1件「・課題名（締切 月/日）」", () => {
  const d = new Date(2026, 11, 18, 23, 59).getTime();
  const text = Doit.listText([{ title: "英語レポート", deadline: d }, { title: "統計", deadline: null }, { title: "フォーム" }]);
  assert.strictEqual(text, "・英語レポート（締切 12/18）\n・統計\n・フォーム");
  assert.strictEqual(Doit.listText([]), "");
});

// ===== 第2段階：声の合言葉（R-17） =====
const FRI = new Date(2026, 11, 18, 12, 0).getTime();
const day = (y, m, d) => new Date(y, m - 1, d, 23, 59).getTime();
test("parseVoice: AC-17a 合言葉で分ける（順不同）", () => {
  assert.deepStrictEqual(Doit.parseVoice("英語の課題 金曜まで まず教科書を開く", FRI), { title: "英語の課題", firstStep: "教科書を開く", deadline: day(2026, 12, 18) });
  assert.deepStrictEqual(Doit.parseVoice("まず教科書を開く 英語の課題 明日まで", FRI), { title: "英語の課題", firstStep: "教科書を開く", deadline: day(2026, 12, 19) });
  assert.deepStrictEqual(Doit.parseVoice("英語の課題、まず教科書を開く。", FRI), { title: "英語の課題", firstStep: "教科書を開く", deadline: null });
});
test("parseVoice: AC-17b 合言葉なし・読めない締め切り・空になる", () => {
  assert.deepStrictEqual(Doit.parseVoice("英語の課題", FRI), { title: "英語の課題", firstStep: null, deadline: null });
  assert.deepStrictEqual(Doit.parseVoice("英語の課題 来月まで", FRI), { title: "英語の課題 来月まで", firstStep: null, deadline: null });
  assert.deepStrictEqual(Doit.parseVoice("明日まで", FRI), { title: "明日まで", firstStep: null, deadline: null });
  assert.deepStrictEqual(Doit.parseVoice("レポート 月曜まで 金曜まで", FRI), { title: "レポート 月曜まで", firstStep: null, deadline: day(2026, 12, 18) });
});
test("dueFromWord: AC-17c", () => {
  assert.strictEqual(Doit.dueFromWord("金曜", FRI), day(2026, 12, 18));
  assert.strictEqual(Doit.dueFromWord("金曜日", FRI), day(2026, 12, 18));
  assert.strictEqual(Doit.dueFromWord("金", FRI), day(2026, 12, 18));
  assert.strictEqual(Doit.dueFromWord("月曜", FRI), day(2026, 12, 21));
  assert.strictEqual(Doit.dueFromWord("今日", FRI), day(2026, 12, 18));
  assert.strictEqual(Doit.dueFromWord("明日", FRI), day(2026, 12, 19));
  assert.strictEqual(Doit.dueFromWord("あさって", FRI), day(2026, 12, 20));
  assert.strictEqual(Doit.dueFromWord("明後日", FRI), day(2026, 12, 20));
  assert.strictEqual(Doit.dueFromWord("15日", FRI), day(2027, 1, 15));
  assert.strictEqual(Doit.dueFromWord("２０日", FRI), day(2026, 12, 20));
  assert.strictEqual(Doit.dueFromWord("12月25日", FRI), day(2026, 12, 25));
  assert.strictEqual(Doit.dueFromWord("1月5日", FRI), day(2027, 1, 5));
  assert.strictEqual(Doit.dueFromWord("12月1日", FRI), day(2027, 12, 1));
  assert.strictEqual(Doit.dueFromWord("十五日", FRI), null);
  assert.strictEqual(Doit.dueFromWord("来月", FRI), null);
});

// ===== 第2段階：途中でやめる（R-18） =====
test("isWaiting / isDoing: 未着手・取り組み中・途中・完了", () => {
  const w = { chakushuAt: null }, d = { chakushuAt: 5 }, p = { chakushuAt: 5, pausedAt: 6 }, c = { chakushuAt: 5, completedAt: 7 };
  assert.deepStrictEqual([w, d, p, c].map(Doit.isWaiting), [true, false, true, false]);
  assert.deepStrictEqual([w, d, p, c].map(Doit.isDoing), [false, true, false, false]);
  assert.deepStrictEqual(Doit.waitingSorted([d, p, c]).length, 1);
});
test("pauseTask / resumeTask: 始めた時刻は変えない", () => {
  const t = { id: "a", chakushuAt: 5, startableAt: 1 };
  const p = Doit.pauseTask(t, 9000, 100);
  assert.deepStrictEqual(p, { id: "a", chakushuAt: 5, startableAt: 9000, pausedAt: 100 });
  const r = Doit.resumeTask(p);
  assert.strictEqual(r.pausedAt, undefined);
  assert.strictEqual(r.chakushuAt, 5);
});
test("resumeChoices: 今夜は 20:00 が過ぎていれば出さない（Review Focus 4）", () => {
  const at19 = new Date(2026, 11, 18, 19, 0).getTime();
  const c = Doit.resumeChoices(at19);
  assert.deepStrictEqual(c.map(x => x.label), ["30分後", "1時間後", "今夜", "明日"]);
  assert.deepStrictEqual(c.map(x => x.at), [at19 + 1800000, at19 + 3600000, new Date(2026, 11, 18, 20, 0).getTime(), at19 + 86400000]);
  const at2030 = new Date(2026, 11, 18, 20, 30).getTime();
  assert.deepStrictEqual(Doit.resumeChoices(at2030).map(x => x.label), ["30分後", "1時間後", "明日"]);
});
test("findWaitingSame: 途中の課題も同じ名前として見つける", () => {
  const tasks = [{ id: "p", title: "統計", chakushuAt: 5, pausedAt: 6, yaranakyaAt: 1 }];
  assert.strictEqual(Doit.findWaitingSame(tasks, "統計").id, "p");
});
test("computeStats: AC-18c 途中の課題があっても数え方は変わらない", () => {
  const base = Doit.computeStats(FIXTURE, NOW);
  const paused = FIXTURE.map((t, i) => i === 0 && t.chakushuAt ? { ...t, pausedAt: t.chakushuAt + 1 } : t);
  const after = Doit.computeStats(paused, NOW);
  assert.strictEqual(after.thisWeek, base.thisWeek);
  assert.strictEqual(after.total, base.total);
});
test("importData: Review Focus 5 pausedAt を残し、数値でなければ断る", () => {
  const cur = { tasks: [], stepTemplates: [], hiddenRoutines: [] };
  const ok = JSON.stringify({ app: "doitnow", version: 1, tasks: [{ id: "x", title: "統計", chakushuAt: 5, pausedAt: 6 }] });
  assert.strictEqual(Doit.importData(ok, cur).tasks[0].pausedAt, 6);
  const bad = JSON.stringify({ app: "doitnow", version: 1, tasks: [{ id: "x", title: "統計", pausedAt: "x" }] });
  assert.throws(() => Doit.importData(bad, cur));
});
test("confirmStart: 途中の課題は始めた時刻を変えずに取り組み中へ戻す", () => {
  const r = Doit.confirmStart({ id: "p", chakushuAt: 5, pausedAt: 6 }, 99);
  assert.strictEqual(r.chakushuAt, 5);
  assert.strictEqual(r.pausedAt, undefined);
});

// ===== 第2段階：時刻つきの通知（R-12） =====
test("notifyPayload: 題名・時刻・アドレスだけ（AC-12b）", () => {
  const at = new Date(2026, 11, 20, 19, 0).getTime();
  const p = Doit.notifyPayload({ title: "英語", firstStep: "教科書を開く", link: "https://x", deadline: 1 }, at, "https://a/b/");
  assert.deepStrictEqual(Object.keys(p).sort(), ["at", "title", "url"]);
  assert.strictEqual(p.title, "英語：教科書を開く");
  assert.strictEqual(p.url, "https://a/b/");
  assert.strictEqual(Doit.notifyPayload({ title: "英語", firstStep: null }, at, "u").title, "英語");
});
test("isoLocal と shortcutUrl", () => {
  const at = new Date(2026, 11, 20, 19, 0, 31).getTime();
  assert.match(Doit.isoLocal(at), /^\d{4}-\d\d-\d\dT\d\d:\d\d:00[+-]\d\d:\d\d$/);
  assert.strictEqual(new Date(Doit.isoLocal(at)).getTime(), new Date(2026, 11, 20, 19, 0).getTime());
  const payload = { title: "英語：教科書を開く", at: Doit.isoLocal(at), url: "https://a/" };
  const u = Doit.shortcutUrl(payload);
  assert.ok(u.startsWith("shortcuts://run-shortcut?name=" + encodeURIComponent("すぐ始める通知") + "&input=text&text="));
  assert.deepStrictEqual(JSON.parse(decodeURIComponent(u.split("&text=")[1])), payload);
});

// ===== 最終レビューの指摘 =====
test("parseVoice: 空白なしの音声入力・「まずは」でも読める", () => {
  assert.deepStrictEqual(Doit.parseVoice("英語の課題明日までまず教科書を開く", FRI), { title: "英語の課題", firstStep: "教科書を開く", deadline: day(2026, 12, 19) });
  assert.deepStrictEqual(Doit.parseVoice("英語の課題 金曜日まで まずは教科書を開く", FRI), { title: "英語の課題", firstStep: "教科書を開く", deadline: day(2026, 12, 18) });
  assert.deepStrictEqual(Doit.parseVoice("レポート12月25日まで", FRI), { title: "レポート", firstStep: null, deadline: day(2026, 12, 25) });
  assert.deepStrictEqual(Doit.parseVoice("お金まで払う", FRI), { title: "お金まで払う", firstStep: null, deadline: null });
});
test("dueFromWord: ない日付は読まない", () => {
  assert.strictEqual(Doit.dueFromWord("2月30日", FRI), null);
  assert.strictEqual(Doit.dueFromWord("31日", new Date(2026, 10, 10, 12).getTime()), null);
});
test("nextAtTime: 過ぎた時刻は翌日", () => {
  const at18 = new Date(2026, 11, 18, 18, 0).getTime();
  assert.strictEqual(Doit.nextAtTime("09:00", at18), new Date(2026, 11, 19, 9, 0).getTime());
  assert.strictEqual(Doit.nextAtTime("21:30", at18), new Date(2026, 11, 18, 21, 30).getTime());
});
