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
