import { test, expect } from "@playwright/test";
import { seed, readTasks } from "./helpers.mjs";

test("AC-03a URLから放り込まれ、再読み込みで二重にならない", async ({ page }) => {
  await page.goto("/?add=" + encodeURIComponent("英語レポート") + "&link=" + encodeURIComponent("https://example.com"));
  await expect.poll(async () => (await readTasks(page)).length).toBe(1);
  const [t] = await readTasks(page);
  expect(t.title).toBe("英語レポート");
  expect(t.link).toBe("https://example.com");
  await expect(page).not.toHaveURL(/add=/);
  await page.reload();
  await expect(page.locator("#title")).toBeVisible();
  expect((await readTasks(page)).length).toBe(1);
});

test("Review Focus 3 課題名がなければ放り込まず、引数は消える", async ({ page }) => {
  await page.goto("/?link=" + encodeURIComponent("https://example.com"));
  await expect(page).not.toHaveURL(/link=/);
  expect(await readTasks(page)).toEqual([]);
});

test("URLから放り込んだ課題は、表示の「取り消す」で消せる", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/?add=" + encodeURIComponent("知らない課題") + "&link=" + encodeURIComponent("https://example.com/x"));
  const undo = page.locator("#toast button", { hasText: "取り消す" });
  await expect(page.locator("#toast")).toContainText("放り込みました：知らない課題");
  await undo.click();
  await expect(page.locator("#toast")).toContainText("取り消しました");
  expect(await readTasks(page)).toEqual([]);
  await page.reload();
  expect(await readTasks(page)).toEqual([]);
});

test("AC-03d URLの ?now= で、今やる（着手を記録）になり、取り消せる", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/?now=" + encodeURIComponent("統計の課題"));
  await expect(page.locator("#sheet")).toBeVisible();
  await expect(page.locator("#sheetText")).toContainText("統計の課題");
  await expect(page).not.toHaveURL(/now=/);
  const [t] = await readTasks(page);
  expect(t.title).toBe("統計の課題");
  expect(typeof t.chakushuAt).toBe("number");
  expect(t.nowStart).toBe(true);
  await page.reload();
  await expect(page.locator("#title")).toBeVisible();
  expect((await readTasks(page)).length).toBe(1);
  // 知らないリンクから開かれたときは、その場で取り消せる
  await page.goto("/?now=" + encodeURIComponent("知らない課題"));
  await page.locator("#sheetUndo").click();
  await expect(page.locator("#toast")).toContainText("取り消しました");
  expect((await readTasks(page)).map(x => x.title)).toEqual(["統計の課題"]);
});

test("AC-03f 止める言葉だけなら登録せず、取り消しましたと出る", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/?add=" + encodeURIComponent("キャンセル"));
  await expect(page.locator("#toast")).toContainText("取り消しました");
  await expect(page).not.toHaveURL(/add=/);
  await page.goto("/?now=" + encodeURIComponent("やめる。"));
  await expect(page.locator("#toast")).toContainText("取り消しました");
  await expect(page.locator("#sheet")).toBeHidden();
  expect(await readTasks(page)).toEqual([]);
});

test("AC-03g 放り込んである同じ名前を ?now= で開くと、その課題を始めたことになる", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/?add=" + encodeURIComponent("統計の課題") + "&link=" + encodeURIComponent("https://example.com/s"));
  await expect.poll(async () => (await readTasks(page)).length).toBe(1);
  const [before] = await readTasks(page);
  await page.goto("/?now=" + encodeURIComponent("統計の課題。"));
  await expect(page.locator("#sheet")).toBeVisible();
  const after = await readTasks(page);
  expect(after.length).toBe(1);
  expect(after[0].id).toBe(before.id);
  expect(after[0].yaranakyaAt).toBe(before.yaranakyaAt);
  expect(typeof after[0].chakushuAt).toBe("number");
  expect(after[0].link).toBe("https://example.com/s");
  // 取り消すと、消えずに「まだ始めていない」に戻る
  await page.locator("#sheetUndo").click();
  await expect(page.locator("#toast")).toContainText("取り消しました");
  const undone = await readTasks(page);
  expect(undone.length).toBe(1);
  expect(undone[0].chakushuAt).toBeNull();
});

test("?now= で開いたとき、前に同じ名前で書いたリンクと一手を引き継ぐ", async ({ page }) => {
  await seed(page, { tasks: [{ id: "old", title: "英語レポート", firstStep: "ファイルを開く", link: "https://example.com/e",
    yaranakyaAt: 1, startableAt: 1, chakushuAt: 2, iyasa: null, deadline: null, weight: null, lookedAt: null }] });
  await page.goto("/?now=" + encodeURIComponent("英語レポート"));
  await expect(page.locator("#sheet")).toBeVisible();
  const t = (await readTasks(page)).find(x => x.id !== "old");
  expect(t.link).toBe("https://example.com/e");
  expect(t.firstStep).toBe("ファイルを開く");
});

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
