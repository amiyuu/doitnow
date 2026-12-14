import { test, expect } from "@playwright/test";
import { seed, readTasks, openTab } from "./helpers.mjs";

const T = new Date(2026, 11, 15, 9, 0).getTime();
const MIN = 60000;
const base = { id: "L", title: "英語レポート", firstStep: "ファイルを開く", yaranakyaAt: T - 3600000, startableAt: T - 3600000, chakushuAt: null };

test.beforeEach(async ({ context }) => {
  await context.route("https://example.com/**", r => r.fulfill({ body: "ok" }));
  // リンク先として開いた新しいタブ（ポップアップ）だけを閉じる
  context.on("page", async p => { if (await p.opener()) p.close().catch(() => {}); });
});
const back = page => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
const task = async page => (await readTasks(page)).find(t => t.id === "L");

async function openLinkAt(page, at) {
  await page.clock.setFixedTime(at);
  await seed(page, { tasks: [{ ...base, link: "https://example.com/hw" }] });
  await page.goto("/");
  await openTab(page, "list");
  await page.locator("#btnOpenLink").click();
}

test("AC-06a リンクを開いた時点では見返した時刻だけ", async ({ page }) => {
  await openLinkAt(page, T);
  await expect.poll(async () => (await task(page)).lookedAt).toBe(T);
  expect((await task(page)).chakushuAt).toBeNull();
});

test("AC-06b 戻って「始めた」でリンクを開いた時刻が着手", async ({ page }) => {
  await openLinkAt(page, T);
  await page.clock.setFixedTime(T + 40 * MIN);
  await back(page);
  await expect(page.locator("#confirmSheet")).toBeVisible();
  await page.locator("#confirmYes").click();
  await expect.poll(async () => (await task(page)).chakushuAt).toBe(T);
});

test("AC-06c 答えずに閉じても次に聞く、時刻はリンクを開いた時刻", async ({ page }) => {
  await openLinkAt(page, T);
  await expect.poll(async () => (await task(page)).lookedAt).toBe(T);
  await page.clock.setFixedTime(T + 5 * 60 * MIN);
  await page.reload();
  await expect(page.locator("#confirmSheet")).toBeVisible();
  await page.locator("#confirmYes").click();
  await expect.poll(async () => (await task(page)).chakushuAt).toBe(T);
});

test("AC-06d 「まだ」なら着手にしない", async ({ page }) => {
  await openLinkAt(page, T);
  await back(page);
  await page.locator("#confirmNo").click();
  await expect(page.locator("#confirmSheet")).toBeHidden();
  expect((await task(page)).chakushuAt).toBeNull();
  await page.reload();
  await expect(page.locator("#title")).toBeVisible();
  await expect(page.locator("#confirmSheet")).toBeHidden();
  await openTab(page, "list");
  await expect(page.locator("#nextBox")).toContainText("英語レポート");
});

test("AC-06e リンクなしは「一手を始める」の時刻が着手", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await seed(page, { tasks: [base] });
  await page.goto("/");
  await openTab(page, "list");
  await page.locator("#btnStepStart").click();
  await expect.poll(async () => (await task(page)).chakushuAt).toBe(T);
});

test("Review Focus 4 答える前に課題を消したら、シートは出ず課題も戻らない", async ({ page }) => {
  await openLinkAt(page, T);
  await expect.poll(async () => (await task(page)).lookedAt).toBe(T);
  await page.evaluate(() => localStorage.setItem("tasks", "[]"));
  await back(page);
  await expect(page.locator("#confirmSheet")).toBeHidden();
  expect(await readTasks(page)).toEqual([]);
});
