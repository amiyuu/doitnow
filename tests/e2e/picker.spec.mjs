import { test, expect } from "@playwright/test";

// 日付・時刻の欄はキーボードが出ない。選ぶ画面が開いている間にページを動かすと、iPhone で固まる疑いがある
test("日付・時刻の欄をタップしてもページを動かさず、文字の欄は真ん中へ動かす", async ({ page }) => {
  await page.addInitScript(() => {
    window.__scrolled = [];
    Element.prototype.scrollIntoView = function () { window.__scrolled.push(this.id); };
  });
  await page.goto("/");
  await page.locator("#more summary").click();
  await page.locator('#due button[data-v="date"]').click();
  await page.locator("#dueDate").focus();
  await page.waitForTimeout(500);
  await page.locator('#startable button[data-v="custom"]').click();
  await expect(page.locator("#startTime")).toBeFocused();
  await page.waitForTimeout(500);
  await page.locator("#title").focus();
  await expect.poll(() => page.evaluate(() => window.__scrolled)).toContain("title");
  expect(await page.evaluate(() => window.__scrolled)).toEqual(["title"]);
});
