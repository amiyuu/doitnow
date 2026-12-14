import { test, expect } from "@playwright/test";
import { seed, readTasks, openTab, FIXTURE, NOW } from "./helpers.mjs";

test("AC-11a 補助 書き出した記録を、別の場所で読み込むと全部出る", async ({ page, browser }) => {
  await page.clock.setFixedTime(NOW);
  await seed(page, { tasks: FIXTURE, stepTemplates: ["ファイルを開く", "自分の一手"], hiddenRoutines: ["古い課題"] });
  await page.goto("/");
  await openTab(page, "stats");
  await page.locator("#exportBtn").click();
  const text = await page.locator("#exportText").inputValue();

  const other = await (await browser.newContext()).newPage();
  await other.goto("http://localhost:4173/");
  await other.locator(".tabs button[data-tab=stats]").click();
  await other.locator("#importText").fill(text);
  await other.locator("#importBtn").click();
  await expect(other.locator("#toast")).toContainText(FIXTURE.length + "件読み込みました");
  expect((await readTasks(other)).map(t => t.id).sort()).toEqual(FIXTURE.map(t => t.id).sort());
  const stored = await other.evaluate(() => [localStorage.getItem("stepTemplates"), localStorage.getItem("hiddenRoutines")]);
  expect(JSON.parse(stored[0])).toEqual(["ファイルを開く", "自分の一手"]);
  expect(JSON.parse(stored[1])).toEqual(["古い課題"]);
  await other.close();
});

test("AC-11c 形の違うデータでは今の記録を消さない", async ({ page }) => {
  await seed(page, { tasks: FIXTURE });
  await page.goto("/");
  await openTab(page, "stats");
  await page.locator("#importText").fill("こんにちは");
  await page.locator("#importBtn").click();
  await expect(page.locator("#toast")).toContainText("読み込めませんでした");
  expect(await readTasks(page)).toEqual(FIXTURE);
});
