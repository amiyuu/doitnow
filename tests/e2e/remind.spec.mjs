import { test, expect } from "@playwright/test";
import { seed, openTab, FIXTURE, NOW } from "./helpers.mjs";

const DAY = 86400000;

test("AC-11d 7日たったら「次はこれ」で書き出しを勧め、書き出すと消える", async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await seed(page, { tasks: FIXTURE.map(t => ({ ...t, yaranakyaAt: NOW - 10 * DAY })) });
  await page.goto("/");
  await openTab(page, "list");
  const box = page.locator("#backupNudge");
  await expect(box).toBeVisible();
  await expect(box).toContainText("書き出");
  await box.locator("button").click();
  await expect(page.locator("#toast")).toContainText(/コピー|コピーしてください/);
  await expect(box).toBeHidden();
  await page.reload();
  await openTab(page, "list");
  await expect(page.locator("#backupNudge")).toBeHidden();
});

test("AC-11d 書き出してから7日たっていなければ勧めない", async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await seed(page, { tasks: FIXTURE.map(t => ({ ...t, yaranakyaAt: NOW - 10 * DAY })) });
  await page.goto("/");
  await page.evaluate(at => localStorage.setItem("lastExportAt", String(at)), NOW - 2 * DAY);
  await page.reload();
  await openTab(page, "list");
  await expect(page.locator("#backupNudge")).toBeHidden();
});

test("AC-11d 集計タブの書き出しでも、最後の書き出し時刻が残る", async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await seed(page, { tasks: FIXTURE });
  await page.goto("/");
  await openTab(page, "stats");
  await page.locator("#exportBtn").click();
  expect(await page.evaluate(() => localStorage.getItem("lastExportAt"))).toBe(String(NOW));
});
