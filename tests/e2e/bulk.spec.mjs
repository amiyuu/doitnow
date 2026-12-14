import { test, expect } from "@playwright/test";
import { readTasks } from "./helpers.mjs";

test("AC-02a 3行貼り付けると3件、空行は数えない", async ({ page }) => {
  await page.goto("/");
  await page.locator("#bulkOpen").click();
  await page.locator("#bulkText").fill("英語\n\n統計\nフォーム");
  await expect(page.locator("#bulkDrop")).toContainText("3件");
  await page.locator("#bulkDrop").click();
  await expect.poll(async () => (await readTasks(page)).length).toBe(3);
  const tasks = await readTasks(page);
  expect(tasks.map(t => t.title).sort()).toEqual(["フォーム", "統計", "英語"].sort());
  expect(new Set(tasks.map(t => t.id)).size).toBe(3);
  for (const t of tasks) { expect(t.firstStep).toBeNull(); expect(t.link).toBeNull(); }
});
