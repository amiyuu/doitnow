# すぐ始める記録 第1段階 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 「今すぐ着手」中心のアプリを、「メモ並みに放り込む → 次はこれで一手とリンクを見て始める」中心に組み替える（第1段階：R-01〜R-11）。

**Architecture:** 画面は今の `index.html`（素のHTML/CSS/JS、ビルドなし）のまま。テストできるよう、DOMに触らない計算（課題名の番号、優先順位、集計、貼り付けの分解、URLの入口、書き出し・読み込み）を新しい `logic.js` に移し、`window.Doit` と Node の `module.exports` の両方で使えるようにする。保存は今と同じ localStorage（claude.ai 上の db 分岐も残す）。確認用は `beta/` に同じファイルをコピーし、保存の名前に `beta-` を付けて本番と分ける。

**Tech Stack:** HTML/CSS/JavaScript（フレームワークなし）、Node 25 の `node:test`（計算のテスト）、`@playwright/test`＋Chromium の iPhone 画面サイズ（画面のテスト）、GitHub Pages（main ブランチのルートを公開中）。

**Spec:** `docs/requirements/2026-12-15-doitnow.md`

## Global Constraints

- 記録（課題名・一手・リンク・時刻）はスマホの外のどこにも送らない。受け取り口・サーバー・データベースは作らない（§5 一般公開2：A、AC-90b）。
- 公開するファイルに秘密の鍵・パスワードを書かない。外部サービスと連携しない（§5、AC-90a）。
- ページは誰でも開けてよい。記録は各自のスマホの中だけ（§5 一般公開1：A）。
- 新しい版はまず `https://amiyuu.github.io/doitnow/beta/` で本人のスマホで試し、問題なければ本番（ルート）を差し替える（§5 一般公開3：A）。確認用は保存の名前の頭に `beta-` を付け、本番の記録を書き換えない。
- 改良前の記録（localStorage の `tasks`・`stepTemplates`・`hiddenRoutines`）はそのまま読めること。課題に足す項目は `link`（URL か null）と `lookedAt`（最後にリンクを開いた時刻 or null）だけ。古い記録に無い項目は null として扱う。
- リンク欄は `http://` か `https://` で始まるものだけ受け付ける。
- お金は0円（GitHub Pages の無料の範囲）。AI 機能は入れない（§6）。
- 持ち主は作った本人。止め方は GitHub Pages の公開停止、データはブラウザのサイトデータ削除で消える（§6）。
- 「次はこれ」は今と同じ順：今取り掛かれる課題のうち、締め切りが近い順 → 軽い順（未選択は普通）→ 取り掛かれる時刻が早い順。なければ全体の1位。
- 一手のテンプレートは今の6つ（ファイルを開く／タイトルだけ書く／1つだけ書き出す／5分だけ集中／前回の振り返りをする／資料を1ページ読む）、上限10個のまま。
- ホーム画面のアイコン名は「すぐ始める」。お手本は iPhone 標準のメモ・リマインダー。
- 言葉はやわらかく：画面上の「着手」は「始める」、「やらなきゃに登録」は「放り込む」に寄せる（集計の数字の意味は変えない）。
- 作業は `stage1` ブランチで行う。main への取り込みと公開は本人の判断。

## 合格条件の対応表

| AC | 内容（短く） | 確かめ方 | タスク |
|---|---|---|---|
| AC-01a | 課題名だけで放り込める | テスト `e2e/capture: AC-01a` | 3 |
| AC-01b | 空なら放り込めない | テスト `e2e/capture: AC-01b` | 3 |
| AC-01c | 一手・リンクが空でも登録できる | テスト `e2e/capture: AC-01c` | 3 |
| AC-02a | 3行貼り付けで3件、空行は数えない | テスト `unit/parseBulk` ＋ `e2e/bulk: AC-02a` | 4 |
| AC-03a | `?add=…&link=…` で放り込み、再読み込みで二重にならない | テスト `unit/readAddParams` ＋ `e2e/entry: AC-03a` | 5 |
| AC-03b | 共有メニューのショートカットで題名とリンクが入る | 人が確認 | 2, 12 |
| AC-03c | Siri で放り込める | 人が確認 | 2, 12 |
| AC-04a | 次はこれが1件だけ、ほかはたたむ | テスト `e2e/next: AC-04a` | 7 |
| AC-04b | カードに締め切り・一手・リンク | テスト `e2e/next: AC-04b` | 7 |
| AC-05a | 一手が空ならテンプレ1タップで始める | テスト `e2e/next: AC-05a` | 7 |
| AC-06a | リンクを開いたら見返し時刻だけ記録 | テスト `e2e/lookback: AC-06a` | 8 |
| AC-06b | 戻って「始めた」でリンクを開いた時刻が着手 | テスト `e2e/lookback: AC-06b` | 8 |
| AC-06c | 答えずに閉じても次に聞く、時刻はリンクを開いた時刻 | テスト `e2e/lookback: AC-06c` | 8 |
| AC-06d | 「まだ」なら着手にしない | テスト `e2e/lookback: AC-06d` | 8 |
| AC-06e | リンクなしは「一手を始める」の時刻が着手 | テスト `e2e/lookback: AC-06e` | 8 |
| AC-07a | 前回のリンクと一手が入る | テスト `unit/previousFor` ＋ `e2e/capture: AC-07a` | 6 |
| AC-08a | 「今やる」でその場で着手 | テスト `e2e/capture: AC-08a` | 3 |
| AC-09a | ボタンがすぐ反応、二度押しで拡大しない | 人が確認（補助テスト `e2e/comfort`） | 9, 12 |
| AC-09b | 入力欄がキーボードに隠れず拡大しない | 人が確認（補助テスト `e2e/comfort`） | 9, 12 |
| AC-09c | スクロールが引っかからない | 人が確認 | 9, 12 |
| AC-10a | ホーム画面に追加、アドレス欄なしで開く | 人が確認（補助テスト `e2e/homescreen`） | 10, 12 |
| AC-11a | 書き出し→読み込みで全部移る | 人が確認（補助テスト `e2e/backup`） | 11, 12 |
| AC-11b | 二回読み込んでも二重にならない | テスト `unit/importData: AC-11b` | 11 |
| AC-11c | 形が違えば今の記録を消さず「読み込めませんでした」 | テスト `unit/importData: AC-11c` ＋ `e2e/backup: AC-11c` | 11 |
| AC-15a | 改良前の記録がそのまま出る | テスト `e2e/compat: AC-15a` | 1 |
| AC-15b | 集計5つの数字が改良前と同じ | テスト `unit/computeStats: AC-15b` ＋ `e2e/compat: AC-15b` | 1 |
| AC-90a | 公開ファイルに鍵がない | テスト `unit/secrets: AC-90a` | 1 |
| AC-90b | 記録を外へ送らない | テスト `e2e/privacy: AC-90b` | 12 |

## Review Focus

1. 課題名やリンクに `<script>` や `"` などが入っていても、そのまま文字として表示され、画面が壊れない（今の `esc()`/`textContent` の使い方を守る）。→ タスク3にテスト追加。
2. メモから貼った行頭の「・」「- 」「□」「- [ ] 」は取り除いて課題名にする。全角スペースだけの行も空行として数えない。→ タスク4にテスト追加。
3. `?add=` に課題名がなく `link` だけのとき、またはリンクが `javascript:` などのとき、課題は作らず（リンクは捨て）、URLから引数は消える。→ タスク5にテスト追加。
4. 「始めた？」を待っている課題を、答える前に削除・編集・別の方法で開始したとき、存在しない課題に着手を書かない（待ち状態を捨てる）。→ タスク8にテスト追加。
5. 確認用（`/beta/`）で操作しても、本番の `tasks` は1件も変わらない。→ タスク1にテスト追加。

---

### Task 1: テストの土台と計算の切り出し（今の動きを固定する）

**Files:**
- Create: `package.json`, `playwright.config.mjs`, `.gitignore`（`node_modules/`, `test-results/`, `playwright-report/`, `.DS_Store`）
- Create: `logic.js`
- Modify: `index.html`（`<script src="logic.js"></script>` を本体の前に読み、`baseName`/`nextTitle`/`numOf`/`routines`/`byPriority`/集計の計算を `Doit.*` に置き換える。`store` の localStorage キーを `Doit.storageKey(name, location.pathname)` 経由にする）
- Test: `tests/unit/logic.test.cjs`, `tests/unit/secrets.test.cjs`, `tests/e2e/helpers.mjs`, `tests/e2e/compat.spec.mjs`

**Interfaces:**
- Produces（`logic.js`。ブラウザでは `window.Doit`、Node では `require("../../logic.js")`）:
  - `Doit.storageKey(name: string, pathname: string): string` — pathname に `/beta/` を含めば `"beta-" + name`、それ以外は `name`
  - `Doit.baseName(title: string): string`, `Doit.nextTitle(latest: string, n: number): string`, `Doit.numOf(title: string): number`（今の実装をそのまま移す）
  - `Doit.routines(tasks: Task[], hidden: Set<string>): Routine[]`（今の `routines()` から `tasks`・`hiddenSet()` を引数にしたもの）
  - `Doit.byPriority(a: Task, b: Task): number`, `Doit.pickNext(tasks: Task[], now: number): Task | null`（未着手を byPriority で並べ、`startOf(t) <= now` の先頭、なければ先頭）
  - `Doit.computeStats(tasks: Task[], now: number): { thisWeek: number, total: number, streak: number, tough: number, finished: number, topSteps: [string, number][] }`（今の `renderStats` の計算部分。`renderStats` はこれを表示するだけにする）
  - `tests/e2e/helpers.mjs`: `seed(page, { tasks, stepTemplates?, hiddenRoutines?, prefix? = "" })`（`addInitScript` で localStorage に入れる）, `readTasks(page, prefix = ""): Promise<Task[]>`

- [ ] **Step 1: `npm init -y`、`npm i -D @playwright/test`、`npx playwright install chromium`。`package.json` の scripts を `"test:unit": "node --test tests/unit/"`, `"test:e2e": "playwright test"`, `"test": "npm run test:unit && npm run test:e2e"` にする。`playwright.config.mjs` は `testDir: "tests/e2e"`、`use: { ...devices["iPhone 13"], browserName: "chromium", baseURL: "http://localhost:4173" }`、`webServer: { command: "python3 -m http.server 4173", port: 4173, reuseExistingServer: true }`**

- [ ] **Step 2: 失敗するテストを書く（`tests/unit/logic.test.cjs`）**

```js
const test = require("node:test"); const assert = require("node:assert");
const Doit = require("../../logic.js");
const at = (d, h) => new Date(2026, 11, d, h, 0).getTime();
const NOW = at(15, 12);
const FIXTURE = [
  { id: "A", title: "英語レポート3", firstStep: "ファイルを開く", yaranakyaAt: at(15, 8), chakushuAt: at(15, 10), completedAt: at(15, 11), iyasa: 4 },
  { id: "B", title: "英語レポート2", firstStep: "ファイルを開く", yaranakyaAt: at(14, 8), chakushuAt: at(14, 9) },
  { id: "C", title: "統計の課題", firstStep: null, yaranakyaAt: at(13, 8), chakushuAt: at(13, 9), iyasa: 5 },
  { id: "D", title: "古い課題", firstStep: null, yaranakyaAt: at(1, 8), chakushuAt: at(1, 9) },
  { id: "E", title: "フォーム記入", firstStep: null, yaranakyaAt: at(15, 9), chakushuAt: null },
];
test("computeStats: AC-15b", () => {
  assert.deepStrictEqual(Doit.computeStats(FIXTURE, NOW),
    { thisWeek: 3, total: 4, streak: 3, tough: 2, finished: 1, topSteps: [["ファイルを開く", 2]] });
});
test("routines: 番号つきは次の番号", () => {
  const r = Doit.routines(FIXTURE, new Set()).find(x => x.title === "英語レポート");
  assert.strictEqual(r.next, "英語レポート4");
});
test("storageKey: beta は分ける", () => {
  assert.strictEqual(Doit.storageKey("tasks", "/doitnow/"), "tasks");
  assert.strictEqual(Doit.storageKey("tasks", "/doitnow/beta/"), "beta-tasks");
});
test("pickNext: 締め切りが近い順", () => {
  const w = [{ id: "x", yaranakyaAt: 0, deadline: at(20, 23) }, { id: "y", yaranakyaAt: 0, deadline: at(16, 23) }];
  assert.strictEqual(Doit.pickNext(w, NOW).id, "y");
});
```

`tests/unit/secrets.test.cjs`（AC-90a）：`index.html`・`logic.js`・`manifest.webmanifest`（あれば）を読み、`/(api[_-]?key|secret|password|token|sk-[A-Za-z0-9]{10,}|AIza[0-9A-Za-z_-]{20,})\s*[:=]/i` に一致しないこと。

`tests/e2e/compat.spec.mjs`：
- `AC-15a`：上の FIXTURE と `stepTemplates: ["ファイルを開く","自分の一手"]`、`hiddenRoutines: ["古い課題"]` を `seed` して `/` を開く。一覧に「フォーム記入」、取り組み中・完了に A〜D の課題名、テンプレに「自分の一手」が出て、課題名の候補に「古い課題」が出ない。
- `AC-15b`：`page.clock.setFixedTime(NOW)` で同じ FIXTURE を開き、集計タブに「3回」「合計：4回」「3日連続」、嫌でも踏み出せた「2回」、一手から完了まで「1回」、よく使う一手「ファイルを開く」「2回」が出る。

- [ ] **Step 3: `npm test` を実行し、`Doit` が無いので unit が失敗し、compat の AC-15a/15b は今の index.html で通ることを確かめる**（AC-15b が今の画面で通る＝期待値が今の動きと一致している証拠）

- [ ] **Step 4: `logic.js` を作り、上の関数を移す。`index.html` から同じ計算を消して `Doit.*` を呼ぶ。localStorage を読む・書く箇所（`tasks`・`stepTemplates`・`hiddenRoutines`）すべてを `Doit.storageKey(…)` 経由にする**

- [ ] **Step 5: `npm test` がすべて通ることを確かめる**

- [ ] **Step 6: Commit** — `git add -A && git commit -m "test: テストの土台を作り、計算を logic.js に切り出す"`

### Task 2: 確認用ページと実機の確かめ（Siri・共有の記録がホーム画面のアプリに届くか）

**Files:**
- Create: `scripts/deploy-beta.sh`（`index.html`・`logic.js`・`manifest.webmanifest`・`icons/` があれば `beta/` にコピーする。それ以外は何もしない）
- Create: `beta/spike.html`（`?add=` の値を `beta-spike` キーに追記し、保存された一覧と「Safari／ホーム画面」のどちらで開いているか（`navigator.standalone`）を表示するだけのページ）
- Create: `docs/shortcut.md`（iPhone のショートカットの作り方：①「やらなきゃ」— 音声入力を受け取り `https://amiyuu.github.io/doitnow/?add=<入力>` を開く ②「すぐ始めるに放り込む」— 共有メニューに表示、Safari のページの題名とURLを受け取り `?add=<題名>&link=<URL>` を開く。確認用は `/beta/` に置き換える手順も書く）

**Interfaces:**
- Produces: `scripts/deploy-beta.sh`（引数なし。以後のタスクの最後で使う）

- [ ] **Step 1: 上の3ファイルを作る。`bash scripts/deploy-beta.sh` を実行して `beta/index.html` ができることを確かめる**
- [ ] **Step 2: `tests/e2e/compat.spec.mjs` に Review Focus 5 のテストを足す**：本番の `tasks` に FIXTURE を seed し、`/beta/` を開いて課題を1件登録しても（Task 3 までは今の「今はできない」で登録）、`readTasks(page, "")` が FIXTURE と同じで、`readTasks(page, "beta-")` が1件。`npm run test:e2e` が通ることを確かめる
- [ ] **Step 3: Commit** — `git commit -m "chore: 確認用ページと実機確認用のページを追加"`
- [ ] **Step 4: 人が確認（本人）**：main に取り込んで公開したあと、iPhone で `beta/spike.html` をホーム画面に追加する。`docs/shortcut.md` の手順で作ったショートカット（URL を `beta/spike.html` に向ける）を Siri と共有メニューから実行し、ホーム画面のアイコンから開いた `spike.html` に項目が出るかを記録する。
  - 出る → 計画どおり進める。
  - 出ない（Safari 側にだけ出る）→ ここで止めて本人と相談する。案：ショートカットは URL を開かず「クリップボードにコピー」し、アプリを開いたときに「コピーした課題を放り込む？」と出す形に Task 5 を変える。

### Task 3: 放り込む画面と「今やる」

**Files:**
- Modify: `index.html`（着手タブを組み替える）
- Modify: `logic.js`
- Test: `tests/unit/logic.test.cjs`, `tests/e2e/capture.spec.mjs`

**Interfaces:**
- Consumes: `Doit.storageKey`, `Doit.routines`
- Produces:
  - `Doit.isValidLink(s: string): boolean` — 前後の空白を除いて `/^https?:\/\/\S+$/i`
  - `Doit.makeTask({ title: string, firstStep?: string|null, link?: string|null, now: number, startableAt?: number, deadline?: number|null, weight?: number|null }): Task` — `id`・`yaranakyaAt: now`・`startableAt`（省略時 now）・`chakushuAt: null`・`iyasa: null`・`link`（不正なら null）・`lookedAt: null`
  - 画面の要素 id：`#title`（課題名）, `#btnDrop`（「放り込む」）, `#btnNowStart`（「今やる」）, `#more`（`<details>`「一手・リンク・締め切りも書く」）, `#firstStep`, `#link`, 既存の `#startable`/`#due`/`#weight`（`#more` の中へ移す）

- [ ] **Step 1: 失敗するテストを書く**
  - unit：`isValidLink("https://classroom.google.com/c/1") === true`、`isValidLink("javascript:alert(1)") === false`、`isValidLink("classroom.google.com") === false`。`makeTask({ title:"英語", link:"ftp://x", now: 1 }).link === null`。
  - e2e `capture.spec.mjs`：
    - `AC-01a`：`/` を開くと `#title` が画面内（`toBeInViewport`）。「英語レポート」と打って `#btnDrop` を押すと、一覧タブの「次はこれ」に「英語レポート」が出る。
    - `AC-01b`：`#title` が空、または空白だけのとき `#btnDrop` と `#btnNowStart` は `disabled`。
    - `AC-01c`：`#more` を開かずに放り込むと保存された課題の `firstStep === null` かつ `link === null`。
    - `AC-08a`：`page.clock.setFixedTime(T)` で「統計」と打ち `#btnNowStart` を押すと、保存された課題の `chakushuAt === T`、取り組み中に「統計」が出て、着手後のシート（`#sheet`）が表示される。
    - Review Focus 1：課題名 `<img src=x onerror=alert(1)>"` を放り込むと、カードにその文字列がそのまま表示され、`dialog` イベントが起きない。
- [ ] **Step 2: `npm test` で新しいテストが失敗することを確かめる**
- [ ] **Step 3: 実装する**：着手タブの一番上に `#title` と `#btnDrop`（大）・`#btnNowStart`（小）を置く。`#more` の中に一手（テンプレのチップ・自分で書く・テンプレに追加/編集）、`#link`、取り掛かる時刻・締め切り・重さを入れる。開始前の「嫌さ」入力欄は消す（着手後のシートで聞く今の流れは残す）。`#link` に不正な値があるときは `#btnDrop` 押下時に「リンクは http:// か https:// で始まるものだけです」と出して保存しない。課題名の「候補から選ぶ」は今まで通り。
- [ ] **Step 4: `npm test` が通ることを確かめる**
- [ ] **Step 5: Commit** — `git commit -m "feat: 課題名だけで放り込める画面と「今やる」"`

### Task 4: メモから貼り付けてまとめて放り込む

**Files:**
- Modify: `logic.js`, `index.html`
- Test: `tests/unit/logic.test.cjs`, `tests/e2e/bulk.spec.mjs`

**Interfaces:**
- Produces: `Doit.parseBulk(text: string): string[]` — 改行（`\r\n`/`\n`）で分け、行頭の `- [ ] `・`- [x] `・`・`・`- `・`* `・`□`・`■` を1つ取り除き、前後の半角/全角空白を除き、空を捨てる
- 画面：`#bulkOpen`（「メモからまとめて貼り付け」）、`#bulkText`（textarea）、`#bulkDrop`（「まとめて放り込む（N件）」N は parseBulk の件数）

- [ ] **Step 1: 失敗するテストを書く**
  - unit：`parseBulk("英語\n\n統計\nフォーム") → ["英語","統計","フォーム"]`。Review Focus 2：`parseBulk("・英語\n- [ ] 統計\n　\n□フォーム\r\n") → ["英語","統計","フォーム"]`。
  - e2e `AC-02a`：`#bulkOpen` を押し、`#bulkText` に `"英語\n\n統計\nフォーム"` を入れると `#bulkDrop` に「3件」、押すと課題が3件増え、それぞれ `firstStep === null`・`link === null`。
- [ ] **Step 2: 失敗を確かめる** — `npm test`
- [ ] **Step 3: 実装する**（登録は `Doit.makeTask` を件数分。同じ `now` でも id は別）
- [ ] **Step 4: 通ることを確かめる** — `npm test`
- [ ] **Step 5: Commit** — `git commit -m "feat: メモからまとめて放り込む"`

### Task 5: URLの入口（`?add=` と `&link=`）

**Files:**
- Modify: `logic.js`, `index.html`（起動時 `store.init()` の後、最初の `render()` の前に処理）
- Test: `tests/unit/logic.test.cjs`, `tests/e2e/entry.spec.mjs`

**Interfaces:**
- Produces: `Doit.readAddParams(search: string): { title: string, link: string|null } | null` — `add` を trim して空なら null。`link` は `isValidLink` を満たすときだけ残す
- 起動時：結果があれば `makeTask` で保存し、トースト「放り込みました：<課題名>」、`history.replaceState(null, "", location.pathname)` で引数を消す。引数があれば結果が null でも消す。

- [ ] **Step 1: 失敗するテストを書く**
  - unit：`readAddParams("?add=%E8%8B%B1%E8%AA%9E&link=https%3A%2F%2Fexample.com")` → `{ title:"英語", link:"https://example.com" }`。Review Focus 3：`readAddParams("?link=https://example.com") === null`、`readAddParams("?add=英語&link=javascript:alert(1)")` → `{ title:"英語", link:null }`。
  - e2e `AC-03a`：`/?add=英語レポート&link=https://example.com` を開くと課題が1件（link つき）でき、`page.url()` に `add=` が無い。`page.reload()` 後も1件のまま。Review Focus 3：`/?link=https://example.com` では課題が増えず、URLから引数が消える。
- [ ] **Step 2: 失敗を確かめる** — `npm test`
- [ ] **Step 3: 実装する**
- [ ] **Step 4: 通ることを確かめる** — `npm test`
- [ ] **Step 5: Commit** — `git commit -m "feat: URLから課題名とリンクを放り込める入口"`

### Task 6: 前回のリンクと一手の使い回し

**Files:**
- Modify: `logic.js`, `index.html`（課題名の候補を選んだとき・課題名の入力が確定したとき）
- Test: `tests/unit/logic.test.cjs`, `tests/e2e/capture.spec.mjs`

**Interfaces:**
- Produces: `Doit.previousFor(tasks: Task[], title: string): { link: string|null, firstStep: string|null }` — `baseName` が同じ課題を `yaranakyaAt` の新しい順に見て、`link` と `firstStep` をそれぞれ「空でない一番新しいもの」から取る
- 画面：候補を選ぶと `#link`・`#firstStep` が空のときだけ前回の値を入れ、`#more` を開く（入っていることが見えるように）

- [ ] **Step 1: 失敗するテストを書く**
  - unit：`[{title:"英語3", link:"https://a", firstStep:null, yaranakyaAt:2}, {title:"英語2", link:"https://old", firstStep:"ファイルを開く", yaranakyaAt:1}]` に対し `previousFor(…, "英語4")` → `{ link:"https://a", firstStep:"ファイルを開く" }`。該当なしは `{ link:null, firstStep:null }`。
  - e2e `AC-07a`：上の2件を seed し、「候補から選ぶ」で「英語4」を選ぶと `#link` が `https://a`、`#firstStep` が「ファイルを開く」。
- [ ] **Step 2: 失敗を確かめる** — `npm test`
- [ ] **Step 3: 実装する**
- [ ] **Step 4: 通ることを確かめる** — `npm test`
- [ ] **Step 5: Commit** — `git commit -m "feat: 同じ課題名なら前回のリンクと一手を使い回す"`

### Task 7: 「次はこれ」カード（締め切り・一手・リンク・テンプレ1タップ）

**Files:**
- Modify: `index.html`（`waitingCard(t, true)`・`renderLists`・`editBlock` にリンク欄）
- Test: `tests/e2e/next.spec.mjs`

**Interfaces:**
- Consumes: `Doit.pickNext`, テンプレート一覧（`stepTemplates`）
- Produces: 次はこれのカード内の要素：`.next-due`（締め切り、あれば）, `.next-step`（一手）, `.next-link`（リンクのドメイン表示）, `.step-pick button`（一手が空のときのテンプレ）, `#btnOpenLink`（「リンクを開いて始める」、リンクがあるときだけ）, `#btnStepStart`（「一手を始める」）。この2つのボタンの動きは Task 8 で作る（このタスクでは表示のみ、押すと今の「着手する」と同じ動き）

- [ ] **Step 1: 失敗するテストを書く**
  - `AC-04a`：未着手3件を seed すると「次はこれ」のカードは1件だけで、「ほかの課題（2件）」はたたまれている（`#list` が hidden）。
  - `AC-04b`：締め切り明日・一手「ファイルを開く」・リンク `https://classroom.google.com/c/1` の課題が次はこれのとき、`.next-due` に「締切 明日」、`.next-step` に「ファイルを開く」、`.next-link` に「classroom.google.com」が出る。
  - `AC-05a`：一手が空の課題では `.step-pick button` にテンプレ6つが並び、「タイトルだけ書く」を押すと `firstStep` が「タイトルだけ書く」で保存され、`#btnStepStart` が押せる状態になる。
- [ ] **Step 2: 失敗を確かめる** — `npm run test:e2e`
- [ ] **Step 3: 実装する**（編集・削除にリンク欄を足す。不正なリンクは保存しない）
- [ ] **Step 4: 通ることを確かめる** — `npm test`
- [ ] **Step 5: Commit** — `git commit -m "feat: 次はこれのカードに締め切り・一手・リンクとテンプレ選択"`

### Task 8: 見返して始める（「始めた？」で着手を確定）

**Files:**
- Modify: `logic.js`, `index.html`（シートを1つ足す：`#confirmSheet`、ボタン `#confirmYes`「始めた」・`#confirmNo`「まだ」）
- Test: `tests/unit/logic.test.cjs`, `tests/e2e/lookback.spec.mjs`

**Interfaces:**
- Consumes: Task 7 の `#btnOpenLink`, `#btnStepStart`
- Produces:
  - 待ち状態は localStorage `Doit.storageKey("pendingStart", …)` に `{ id: string, at: number }` で1件だけ持つ
  - `Doit.confirmStart(task: Task, at: number): Task` — `chakushuAt` が null のときだけ `at` を入れる（入っていればそのまま返す）
- 動き：`#btnOpenLink` → `lookedAt = now` を保存、pendingStart を保存、`window.open(link, "_blank", "noopener")`。`visibilitychange` で visible になったとき、および起動時に pendingStart があれば `#confirmSheet` を出す。「始めた」→ `confirmStart(task, pending.at)` を保存してから今の嫌さシートへ。「まだ」→ pendingStart を消すだけ。pendingStart の課題が無い・すでに着手済みならシートを出さずに消す。`#btnStepStart` → 今の「着手する」と同じく押した時刻で着手。

- [ ] **Step 1: 失敗するテストを書く**
  - unit：`confirmStart({chakushuAt:null}, 5).chakushuAt === 5`、`confirmStart({chakushuAt:3}, 5).chakushuAt === 3`。
  - e2e（`context.on("page")` で開いた新しいタブを閉じる。戻ったことは `page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")))` で再現。時刻は `page.clock`）：
    - `AC-06a`：T に `#btnOpenLink` を押すと新しいタブが開き、課題の `lookedAt === T`、`chakushuAt === null`。
    - `AC-06b`：その後 T+40分に戻ると `#confirmSheet` が出て、`#confirmYes` で `chakushuAt === T`。
    - `AC-06c`：T に開いて答えずに `page.reload()`、時計を T+5時間にして開くと `#confirmSheet` が出て、`#confirmYes` で `chakushuAt === T`。
    - `AC-06d`：`#confirmNo` を押すと `chakushuAt === null` のままで、課題は「次はこれ」に残り、再読み込みしてもシートは出ない。
    - `AC-06e`：リンクなしの課題で T に `#btnStepStart` を押すと `chakushuAt === T`。
    - Review Focus 4：`#btnOpenLink` の後、答える前にその課題を削除して戻ると、シートは出ず、課題も復活しない。
- [ ] **Step 2: 失敗を確かめる** — `npm test`
- [ ] **Step 3: 実装する**
- [ ] **Step 4: 通ることを確かめる** — `npm test`
- [ ] **Step 5: Commit** — `git commit -m "feat: リンクを開いた時刻を記録し、始めた？で着手を確定"`

### Task 9: スマホでの心地よさと言葉

**Files:**
- Modify: `index.html`（CSS と文言）
- Test: `tests/e2e/comfort.spec.mjs`（補助。本番の判定は人が確認）

**Interfaces:**
- Produces: なし（見た目と文言のみ）

- [ ] **Step 1: 補助テストを書く**：すべての `button` の計算後スタイルが `touch-action: manipulation`。すべての `input`・`textarea` の `font-size` が 16px 以上（iPhone で勝手に拡大されない）。`#title` を focus したあと `toBeInViewport()`。タブ名に「着手」「やらなきゃに登録」の文字が無い。
- [ ] **Step 2: 失敗を確かめる** — `npm run test:e2e`
- [ ] **Step 3: 実装する**：`button { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }` と、押した瞬間の見た目（`:active` で少し縮む・色が変わる、`transition` は 80ms 以下）。入力欄は 16px。入力欄の focus 時に `scrollIntoView({ block: "center" })`。モーダルの一覧は `overscroll-behavior: contain`、それ以外に入れ子のスクロールを作らない。タブ名は「放り込む／次はこれ／集計」、画面の「着手」は「始める」に置き換える（集計の見出しの意味は変えない）。
- [ ] **Step 4: 通ることを確かめる** — `npm test`
- [ ] **Step 5: Commit** — `git commit -m "style: スマホで押しやすく、拡大されず、言葉をやわらかく"`

### Task 10: ホーム画面に追加できるようにする

**Files:**
- Create: `manifest.webmanifest`（`name: "すぐ始める記録"`, `short_name: "すぐ始める"`, `start_url: "./"`, `scope: "./"`, `display: "standalone"`, `background_color`・`theme_color` は今の `--paper`, icons 192/512）
- Create: `icons/icon-180.png`, `icons/icon-192.png`, `icons/icon-512.png`（「始」の1文字。`scripts/make-icons.mjs` で Playwright のスクリーンショットから作る）
- Modify: `index.html`（`<link rel="manifest">`, `<link rel="apple-touch-icon" href="icons/icon-180.png">`, `<meta name="apple-mobile-web-app-capable" content="yes">`, `<meta name="apple-mobile-web-app-title" content="すぐ始める">`）, `scripts/deploy-beta.sh`（manifest と icons もコピー）
- Test: `tests/e2e/homescreen.spec.mjs`（補助）

- [ ] **Step 1: 補助テストを書く**：`/manifest.webmanifest` を取得して JSON として読め、`short_name === "すぐ始める"`、`display === "standalone"`、icons の各ファイルが 200 で返る。`apple-touch-icon` の画像が 200。
- [ ] **Step 2: 失敗を確かめる** — `npm run test:e2e`
- [ ] **Step 3: 実装する**
- [ ] **Step 4: 通ることを確かめる** — `npm test`
- [ ] **Step 5: Commit** — `git commit -m "feat: ホーム画面に追加できるようにする"`

### Task 11: 記録の書き出し・読み込み（引っ越しとバックアップ）

**Files:**
- Modify: `logic.js`, `index.html`（集計タブの一番下に「記録の書き出し・読み込み」）
- Test: `tests/unit/logic.test.cjs`, `tests/e2e/backup.spec.mjs`

**Interfaces:**
- Produces:
  - `Doit.exportData({ tasks, stepTemplates, hiddenRoutines }): string` — `JSON.stringify({ app: "doitnow", version: 1, exportedAt: number, tasks, stepTemplates, hiddenRoutines })`
  - `Doit.importData(text: string, current: { tasks, stepTemplates, hiddenRoutines }): { tasks, stepTemplates, hiddenRoutines, added: number }` — `app !== "doitnow"`・JSON でない・`tasks` が配列でない・課題に `id`/`title` が無い、のどれかなら `Error("invalid")` を投げる。課題は `id` で合わせ、今ある id は上書きしない（追加のみ）。テンプレは和集合で先頭から10個まで。候補から外した課題名は和集合。
  - 画面：`#exportBtn`（「書き出し（コピー）」：クリップボードへ。失敗したら `#exportText` に表示して選択）、`#importText`、`#importBtn`（「貼り付けて読み込む」→「N件読み込みました」／失敗時「読み込めませんでした」）

- [ ] **Step 1: 失敗するテストを書く**
  - unit `AC-11b`：同じ書き出しを2回 `importData` しても `tasks.length` は1回目と同じで、2回目の `added === 0`。
  - unit `AC-11c`：`importData("メモの文章", cur)`・`importData('{"app":"other"}', cur)` が throw し、`cur` は変わらない。
  - e2e `AC-11a`（補助）：FIXTURE を seed したページで書き出した文字列を、空の別コンテキストで読み込むと、一覧・取り組み中・完了・テンプレ・候補が FIXTURE と同じになる。
  - e2e `AC-11c`：`#importText` に「こんにちは」を入れて `#importBtn` を押すと「読み込めませんでした」が出て、課題数が変わらない。
- [ ] **Step 2: 失敗を確かめる** — `npm test`
- [ ] **Step 3: 実装する**
- [ ] **Step 4: 通ることを確かめる** — `npm test`
- [ ] **Step 5: Commit** — `git commit -m "feat: 記録の書き出しと読み込み"`

### Task 12: 外へ送らないことの確認と、確認用への公開・実機チェック

**Files:**
- Test: `tests/e2e/privacy.spec.mjs`
- Create: `docs/stage1-checklist.md`（人が確認する項目の手順と記入欄）

- [ ] **Step 1: テストを書く**（AC-90b）：`page.on("request")` ですべてのリクエストを集め、課題を放り込む→次はこれで始める→完了→書き出し、まで操作する。`localhost:4173` 以外への要求が、フォント（`fonts.googleapis.com`・`fonts.gstatic.com`）以外に無いこと。すべての要求の URL と送信本文に課題名（`ZZ秘密の課題ZZ`）が含まれないこと。method が GET 以外の要求が無いこと。
- [ ] **Step 2: `npm test` がすべて通ることを確かめる**
- [ ] **Step 3: `docs/stage1-checklist.md` を書く**：AC-03b・AC-03c・AC-09a・AC-09b・AC-09c・AC-10a・AC-11a を、iPhone での手順（確認用の URL `https://amiyuu.github.io/doitnow/beta/`）と「できた／できない／メモ」の欄つきで並べる。
- [ ] **Step 4: `bash scripts/deploy-beta.sh` を実行し、Commit** — `git add -A && git commit -m "test: 記録を外へ送らないことの確認と第1段階のチェックリスト"`
- [ ] **Step 5: 人が確認（本人）**：main に取り込んで公開したら、チェックリストを iPhone で上から確かめる。すべて「できた」なら、本番（ルート）を差し替えるかを本人が決める。続けて requirements-verify で要件定義書と照合し、/security-review を通す。
