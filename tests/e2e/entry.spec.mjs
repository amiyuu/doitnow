import { test, expect } from "@playwright/test";
import { readTasks } from "./helpers.mjs";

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
