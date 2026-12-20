# doitnow 第2段階 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 通知（リマインダー・毎日のオートメーション）、声の合言葉、途中でやめる を足し、忙しい日でも見返して、一手からすぐ始められるようにする。

**Architecture:** 今の1枚の `index.html`（画面）と `logic.js`（計算、UMD で `window.Doit` / `module.exports`）に足す。通知はサーバーを使わず、`shortcuts://run-shortcut` で iPhone のショートカットに JSON を渡し、ショートカットがリマインダーを作る。保存は今の localStorage（`K(name)`、確認用は `beta-` 付き）。

**Tech Stack:** バニラ HTML/CSS/JS、node:test（`tests/unit/*.test.cjs`）、Playwright（iPhone 13、ポート 4173、globalSetup が `scripts/deploy-beta.sh` を流す）。

**Spec:** `docs/requirements/2026-12-15-doitnow.md`（第2段階：R-12・R-13・R-17・R-18）

## Global Constraints

- 記録は各自のスマホの中だけ。課題の中身をインターネットのどこにも送らない（AC-90b・AC-12d）。サーバー・データベース・プッシュ通知は作らない。
- 公開ファイルに秘密の鍵・パスワードを書かない（AC-90a、`tests/unit/secrets.test.cjs`）。
- 通知は iPhone のリマインダー（時刻つき）とショートカットのオートメーション（毎日 8:00・19:00 の例）。カレンダー・.ics は使わない。
- リマインダーの題名は「課題名：一手」（一手がなければ課題名）。メモ欄にアプリのアドレス（確認用ページでは `https://amiyuu.github.io/doitnow/beta/`、本番は `https://amiyuu.github.io/doitnow/`。`location.origin + location.pathname` で決まる）。
- ショートカット名は「すぐ始める通知」。渡す text は JSON `{"title":"…","at":"2026-12-20T19:00:00+09:00","url":"…"}`（日本時間の ISO、オフセット付き）。
- 「通知を使う」は集計タブに置き、保存の名前は `notify`（`K("notify")`、値 `"1"` でオン）。最初はオフ。書き出し・読み込みに含めない。
- ショートカットを呼ぶのは「選んだ時刻が今より1分以上あと」のときだけ。「今から」・まとめて放り込む・URL の入口・今やるでは呼ばない。
- 「途中」は `pausedAt`（数値）を足し、再開時刻は `startableAt`。`chakushuAt` は変えない。嫌さのシートは始め直しでは出さない。
- 「途中でやめる」の選択肢：30分後・1時間後・今夜（今日 20:00、もう過ぎていれば出さない）・明日（明日の今と同じ時刻）・時刻指定。
- 合言葉は URL の入口（`?add=`・`?now=`）だけで読む。止める言葉の判定は合言葉より先。漢数字は読まない。
- 新しい版は確認用ページ（/beta/）で試してから本番。本番への取り込みは本人が決める。git の作者は GitHub の公開用アドレス、`git add` はファイル名を指定（手元の xlsx・pdf・docx・poster・README.md・doitonow.md を入れない）。
- 言葉はやわらかく（R-09）。

## AC 対応表

| AC | 内容（短く） | 確かめるテスト |
|---|---|---|
| AC-12a | 時刻を選んで放り込むとリマインダーができ、その時刻に鳴る | 人が確認（Task 1 の実機確認、Task 6 のチェックリスト） |
| AC-12b | 渡すのは題名・時刻・アドレスだけ。時刻なし・今やるでは呼ばない | e2e `notify.spec.mjs`「AC-12b …」2件、unit `notifyPayload` |
| AC-12c | 「通知を使う」がオフなら呼ばない（最初はオフ） | e2e `notify.spec.mjs`「AC-12c …」 |
| AC-12d | 課題の中身をインターネットに送らない | e2e `privacy.spec.mjs`「AC-12d …」 |
| AC-13a | 毎日朝と夜に通知が来て、そこからアプリを開ける | 人が確認（Task 1、Task 6） |
| AC-17a | 合言葉で課題名・締め切り・一手が分かれる（順不同） | unit `parseVoice: AC-17a`、e2e `entry.spec`「AC-17a …」 |
| AC-17b | 合言葉なしは今と同じ。読めない締め切りは課題名に残す | unit `parseVoice: AC-17b` |
| AC-17c | 金曜→今日が金曜なら今日、15日→過ぎたら来月、12月25日→過ぎたら来年 | unit `dueFromWord: AC-17c` |
| AC-17d | `?now=` でも合言葉を読み、同じ名前を探して空欄だけ埋める | e2e `entry.spec`「AC-17d …」 |
| AC-17e | Siri で締め切りと一手つきで入る | 人が確認（Task 6） |
| AC-18a | 途中でやめる → 「途中」で外れ、その時刻に候補へ。始めた時刻は不変 | e2e `pause.spec.mjs`「AC-18a …」、unit `pauseTask` |
| AC-18b | 途中でやめるの時刻にリマインダーが鳴る | 人が確認（Task 6）。呼び出しは e2e `notify.spec`「AC-18b 呼び出し」 |
| AC-18c | 始め直すと取り組み中へ。集計は二重に数えない | e2e `pause.spec.mjs`「AC-18c …」、unit `computeStats` 途中つき |

## Review Focus

1. 課題名そのものが合言葉だけ（例：「明日まで」）→ 課題名が空にならず「明日まで」で放り込まれる。→ Task 2 の unit。
2. 「途中」の課題のリンクを開いて戻り「始めた？」で「はい」→ `chakushuAt` は最初のまま、`pausedAt` だけ消える。→ Task 4 の e2e。
3. 「時刻指定」で今より前の時刻を選んだ → 翌日のその時刻でリマインダーを作る（放り込むときの今の動きと同じ）。→ Task 5 の e2e。
4. 20:00 を過ぎてから「途中でやめる」→「今夜」が出ない。→ Task 4 の unit `resumeChoices`。
5. 書き出し → 読み込みで `pausedAt` が残る／数値でない `pausedAt` は読み込みを断る。→ Task 4 の unit `importData`。

---

### Task 1: iPhone 実機での確認（作る前のゲート）

**Files:**
- Create: `beta/notify-spike.html`（確認用。deploy-beta.sh は上書きしない）
- Modify: `docs/shortcut.md`（④「すぐ始める通知」⑤「毎日の通知」の作り方の下書き）
- Modify: `docs/stage1-checklist.md` → 新しく `docs/stage2-checklist.md` を作る

- [ ] **Step 1:** `beta/notify-spike.html` に「2分後に通知を作る」ボタンを置く。押すと `window.open("shortcuts://run-shortcut?name=" + encodeURIComponent("すぐ始める通知") + "&input=text&text=" + encodeURIComponent(JSON.stringify({ title: "テスト課題：教科書を開く", at: <2分後の ISO+09:00>, url: "https://amiyuu.github.io/doitnow/beta/" })), "_self")`。画面に送った JSON も表示する。
- [ ] **Step 2:** `docs/shortcut.md` に ④（入力から辞書を取得 → title・at・url を取り出す → 日付を取得（at）→ リマインダーを追加（題名 title、通知 日付、メモ url）→ URLを開く（url））と ⑤（オートメーション → 時刻 8:00／19:00 → 「すぐに実行」→ 通知を表示「次はこれ、一手だけどう？」）を書く。
- [ ] **Step 3:** `docs/stage2-checklist.md` に確かめる表（Safari からショートカットが開くか／毎回確認が出るか／リマインダーが2分後に鳴るか／アプリに戻るか／オートメーションの通知からアプリを開けるか）を作る。
- [ ] **Step 4:** コミットして、beta 用の PR を作る（本人が取り込みを決める）。
- [ ] **Step 5:** 本人の結果を待つ。だめな項目があれば要件定義書に戻って作り方を決め直し、この計画の Task 5 を直す。結果をチェックリストに記録してコミット。

### Task 2: 声の合言葉の読み取り（logic.js）

**Files:** Modify `logic.js`、Test `tests/unit/logic.test.cjs`

**Interfaces:**
- Produces: `Doit.dueFromWord(word: string, now: number) -> number | null`（「〜まで」を除いた語から、その日の 23:59 の時刻。読めなければ null）
- Produces: `Doit.parseVoice(text: string, now: number) -> { title: string, firstStep: string | null, deadline: number | null }`

- [ ] **Step 1: 失敗するテストを書く**（`NOW` は fixture の時刻を使わず、各テストで `new Date(2026, 11, 18, 12, 0).getTime()`（金曜）を使う）

```js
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
  assert.deepStrictEqual(Doit.parseVoice("レポート 月曜まで 金曜まで", FRI).deadline, day(2026, 12, 18));
});
test("dueFromWord: AC-17c", () => {
  assert.strictEqual(Doit.dueFromWord("金曜", FRI), day(2026, 12, 18));
  assert.strictEqual(Doit.dueFromWord("金曜日", FRI), day(2026, 12, 18));
  assert.strictEqual(Doit.dueFromWord("月曜", FRI), day(2026, 12, 21));
  assert.strictEqual(Doit.dueFromWord("今日", FRI), day(2026, 12, 18));
  assert.strictEqual(Doit.dueFromWord("あさって", FRI), day(2026, 12, 20));
  assert.strictEqual(Doit.dueFromWord("15日", FRI), day(2027, 1, 15));
  assert.strictEqual(Doit.dueFromWord("２０日", FRI), day(2026, 12, 20));
  assert.strictEqual(Doit.dueFromWord("12月25日", FRI), day(2026, 12, 25));
  assert.strictEqual(Doit.dueFromWord("1月5日", FRI), day(2027, 1, 5));
  assert.strictEqual(Doit.dueFromWord("12月1日", FRI), day(2027, 12, 1));
  assert.strictEqual(Doit.dueFromWord("十五日", FRI), null);
  assert.strictEqual(Doit.dueFromWord("来月", FRI), null);
});
```

- [ ] **Step 2:** `node --test tests/unit/*.test.cjs` → FAIL（`parseVoice is not a function`）
- [ ] **Step 3:** 実装。区切りは `/[\s\u3000、。，．,]+/`。「まで」で終わる語のうち `dueFromWord` が読めた最後の1つを締め切りにし、その語を外す。「まず」で始まる語から、次の締め切りの語の前まで（なければ最後まで）を一手にする（語は空白1つでつなぐ）。残りを空白1つでつないで課題名。課題名が空なら `{ title: normTitle(text), firstStep: null, deadline: null }`。全角数字は半角にしてから読む。曜日は「月火水木金土日」＋任意の「曜」「曜日」。
- [ ] **Step 4:** `node --test tests/unit/*.test.cjs` → PASS（全件）
- [ ] **Step 5:** コミット `feat: 声の合言葉（〜まで・まず〜）を読み取る`

### Task 3: URL の入口で合言葉を使う（index.html）

**Files:** Modify `index.html`（`takeAddParams`・`startNow`）、Test `tests/e2e/entry.spec.mjs`

**Interfaces:** Consumes `Doit.parseVoice`。`startNow(title, firstStep, link, deadline)` に第4引数を足す（同じ名前があれば、その課題の空の一手・締め切りだけ埋める）。

- [ ] **Step 1: 失敗するテスト**

```js
test("AC-17a URLの合言葉で、締め切りと一手つきで放り込まれる", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 18, 12, 0));
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/?add=" + encodeURIComponent("英語の課題 金曜まで まず教科書を開く"));
  await expect.poll(async () => (await readTasks(page)).length).toBe(1);
  const [t] = await readTasks(page);
  expect(t.title).toBe("英語の課題");
  expect(t.firstStep).toBe("教科書を開く");
  expect(t.deadline).toBe(new Date(2026, 11, 18, 23, 59).getTime());
});
test("AC-17d ?now= でも合言葉を読み、同じ名前の空欄だけ埋める", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 18, 12, 0));
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/?add=" + encodeURIComponent("統計 まず問1を読む"));
  await expect.poll(async () => (await readTasks(page)).length).toBe(1);
  await page.goto("/?now=" + encodeURIComponent("統計 明日まで まず別の一手"));
  await expect(page.locator("#sheet")).toBeVisible();
  const ts = await readTasks(page);
  expect(ts.length).toBe(1);
  expect(ts[0].firstStep).toBe("問1を読む");
  expect(ts[0].deadline).toBe(new Date(2026, 11, 19, 23, 59).getTime());
  expect(typeof ts[0].chakushuAt).toBe("number");
});
```

- [ ] **Step 2:** `npx playwright test tests/e2e/entry.spec.mjs` → 2件 FAIL
- [ ] **Step 3:** `takeAddParams` で、止める言葉の判定のあと `parseVoice(title, Date.now())` を通す。`?add=` は `makeTask({ title, firstStep, link, deadline, now })`、`?now=` は `startNow(title, firstStep || prev.firstStep, link || prev.link, deadline)`。
- [ ] **Step 4:** `npm test` → 全件 PASS
- [ ] **Step 5:** コミット `feat: 声の入口で合言葉を読み、締め切りと一手を入れる`

### Task 4: 途中でやめる（logic.js・index.html）

**Files:** Modify `logic.js`・`index.html`（`renderLists`・`doingCard`・カードの `start`・`confirmYes`/`checkPending`・`findWaitingSame`）、Test `tests/unit/logic.test.cjs`・Create `tests/e2e/pause.spec.mjs`

**Interfaces:**
- Produces: `Doit.isWaiting(t) -> boolean`（`!t.completedAt && (!t.chakushuAt || !!t.pausedAt)`）、`Doit.isDoing(t) -> boolean`（`!!t.chakushuAt && !t.completedAt && !t.pausedAt`）。`waitingSorted`・`findWaitingSame` は `isWaiting` を使う。
- Produces: `Doit.pauseTask(t, resumeAt: number, now: number) -> task`（`{ ...t, pausedAt: now, startableAt: resumeAt }`）、`Doit.resumeTask(t) -> task`（`pausedAt` を消す。`chakushuAt` はそのまま）
- Produces: `Doit.resumeChoices(now: number) -> Array<{ label: string, at: number }>`（30分後・1時間後・今夜（今日 20:00 が now+60000 より後のときだけ）・明日（now+24h）。時刻指定は画面側）
- `importData` の TIMES に `pausedAt` を足す。

- [ ] **Step 1: 失敗する unit テスト**：`isWaiting`/`isDoing`（未着手・取り組み中・途中・完了の4件）、`pauseTask`（chakushuAt 不変・pausedAt=now・startableAt=resumeAt）、`resumeTask`、`resumeChoices`（19:00 → 4件で今夜=20:00、20:30 → 「今夜」なし）、`computeStats` に途中の課題を足しても `thisWeek`・`total` が変わらない、`importData` が `pausedAt` を残し、`pausedAt:"x"` を断る。
- [ ] **Step 2:** unit → FAIL
- [ ] **Step 3:** logic.js に実装
- [ ] **Step 4: 失敗する e2e**（`pause.spec.mjs`）
  - 「AC-18a 途中でやめると途中の印で外れ、その時刻に次はこれの候補になる」：seed で取り組み中の課題1件（`chakushuAt` 固定）→ 取り組み中のカードを開く → 「途中でやめる」→「1時間後」→ `#doing` から消え、記録の `pausedAt` が数値・`chakushuAt` 不変・`startableAt`=1時間後。`page.clock` を2時間進めて再描画すると「次はこれ」に出て「途中」の印がある。
  - 「AC-18c 始め直すと取り組み中に戻り、二重に数えない」：途中の課題を「一手を始める」→ `#doing` に戻る、`pausedAt` がない、嫌さのシートは出ない、集計の「この7日間に踏み出した一歩目」が1のまま。
  - 「Review Focus 2 途中の課題のリンクを開いて『始めた？』→はい」：`chakushuAt` 不変、`pausedAt` が消える。
- [ ] **Step 5:** e2e → FAIL
- [ ] **Step 6:** index.html：`renderLists` の waiting/doing を `isWaiting`/`isDoing` に。`doingCard` に「途中でやめる（また後で）」ボタン → 押すと `resumeChoices(now)` のボタンと時刻指定（`<input type="time">`、過ぎていれば翌日）を出し、選ぶと `pauseTask` を保存して「また HH:MM に」と表示。カードの見出しに `pausedAt` があれば「途中」の印。カードの `start`：`t.pausedAt` なら `resumeTask(t)` を保存し、シートは出さず「続きを始めました」。`checkPending`/`confirmYes` は `t.chakushuAt && !t.pausedAt` のとき打ち切り、途中なら `resumeTask`。
- [ ] **Step 7:** `npm test` → 全件 PASS
- [ ] **Step 8:** コミット `feat: 途中でやめて、また後で始められるようにする`

### Task 5: 時刻つきの通知（logic.js・index.html）

**Files:** Modify `logic.js`・`index.html`（集計タブの設定、`btnDrop`、途中でやめる）、Test `tests/unit/logic.test.cjs`・Create `tests/e2e/notify.spec.mjs`・Modify `tests/e2e/privacy.spec.mjs`

**Interfaces:**
- Produces: `Doit.isoLocal(ms: number) -> string`（例 `2026-12-20T19:00:00+09:00`。端末のタイムゾーンのオフセットで書く）
- Produces: `Doit.notifyPayload(t, at: number, appUrl: string) -> { title, at, url }`（title は `firstStep ? title + "：" + firstStep : title`）
- Produces: `Doit.shortcutUrl(payload) -> string`（`"shortcuts://run-shortcut?name=" + encodeURIComponent("すぐ始める通知") + "&input=text&text=" + encodeURIComponent(JSON.stringify(payload))`）
- index.html: `notifyOn() -> boolean`（`localStorage.getItem(K("notify")) === "1"`）、`requestReminder(t, at)`（オンのときだけ `window.open(Doit.shortcutUrl(...), "_self")`）。

- [ ] **Step 1: 失敗する unit テスト**：`notifyPayload`（一手あり → "英語：教科書を開く"、なし → "英語"、キーが title・at・url の3つだけ）、`shortcutUrl` が decode すると元の JSON に戻る、`isoLocal` の形（`/^\d{4}-\d\d-\d\dT\d\d:\d\d:00[+-]\d\d:\d\d$/`）。
- [ ] **Step 2:** unit → FAIL、実装、PASS
- [ ] **Step 3: 失敗する e2e**（`notify.spec.mjs`、`page.addInitScript` で `window.open` を差し替えて呼ばれた URL を `window.__opened` に貯める）
  - 「AC-12c 通知を使うがオフなら呼ばない」：最初の状態で「1時間後」を選んで放り込む → `__opened` が空。集計タブの「通知を使う」が外れている。
  - 「AC-12b 時刻を選ぶと題名・時刻・アドレスだけを渡す」：集計タブで「通知を使う」をオン → 一手「教科書を開く」つきで「1時間後」で放り込む → `__opened` が1件、decode した JSON が `{ title: "英語：教科書を開く", at: <1時間後の isoLocal>, url: <origin+pathname> }` だけ。
  - 「AC-12b 時刻なし・今やるでは呼ばない」：オンのまま「今から」で放り込む・「今やる」→ `__opened` が空。
  - 「AC-18b 呼び出し」：オンのまま取り組み中の課題を「途中でやめる」→「30分後」→ `__opened` が1件で at が30分後。
  - 「Review Focus 3 過ぎた時刻指定は翌日で渡す」：時刻指定で今より前の時刻 → at が翌日。
  - `privacy.spec.mjs` に「AC-12d 通知がオンでも課題を外へ送らない」：オンで時刻つきで放り込み、外部へのリクエストが0件、課題名を含むリクエストがない。
- [ ] **Step 4:** e2e → FAIL
- [ ] **Step 5:** index.html：集計タブの「記録の書き出し・読み込み」の上に「通知」セクション（チェックボックス `#notifyToggle`「通知を使う（ショートカット『すぐ始める通知』を作ってから）」と、`docs/shortcut.md` の作り方へのリンク `https://github.com/amiyuu/doitnow/blob/main/docs/shortcut.md`）。`btnDrop` で `task.startableAt > now + 60000` なら保存後に `requestReminder(task, task.startableAt)`。途中でやめるで保存後に `requestReminder(paused, resumeAt)`。
- [ ] **Step 6:** `npm test` → 全件 PASS
- [ ] **Step 7:** コミット `feat: 時刻を選んだ課題と途中でやめた課題をリマインダーで知らせる`

### Task 6: 手順書・チェックリスト・確認用ページ

**Files:** Modify `docs/shortcut.md`（合言葉の言い方、Task 1 の結果を反映した④⑤）、`docs/stage2-checklist.md`（AC-12a・13a・17e・18b の行）、`beta/`（`scripts/deploy-beta.sh`）

- [ ] **Step 1:** shortcut.md に「声の合言葉」（例「英語の課題 金曜まで まず教科書を開く」、読める締め切りの言い方）を足す。
- [ ] **Step 2:** checklist に AC-12a・13a・17e・18b の手順と期待を書く。
- [ ] **Step 3:** `bash scripts/deploy-beta.sh` → `npm test` → 全件 PASS
- [ ] **Step 4:** コミット（docs と beta を分けて2つ）

### Task 7: 仕上げ

- [ ] **Step 1:** 新しいレビュー役で枝全体を見る（executing-plans の Final Review）。
- [ ] **Step 2:** 確認用ページだけの PR を作る（本人の判断で取り込み）。本人の iPhone 確認のあと、requirements-verify と /security-review を勧める。
