import { test, expect } from "@playwright/test";
import { seed, openTab, readTasks, FIXTURE, NOW } from "./helpers.mjs";

test("AC-15a 改良前の記録がそのまま出る", async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await seed(page, { tasks: FIXTURE, stepTemplates: ["ファイルを開く", "自分の一手"], hiddenRoutines: ["古い課題"] });
  await page.goto("/");
  await expect(page.locator("#stepSugg")).toContainText("自分の一手");
  await page.locator("#pickTitle").click();
  await expect(page.locator("#titleList")).toContainText("英語レポート4");
  await expect(page.locator("#titleList")).not.toContainText("古い課題");
  await page.locator("#closeTitleModal").click();
  await openTab(page, "list");
  await expect(page.locator("#nextBox")).toContainText("フォーム記入");
  for (const t of ["英語レポート2", "統計の課題", "古い課題"]) await expect(page.locator("#doing")).toContainText(t);
  await expect(page.locator("#doneCount")).toHaveText("1");
});

test("AC-15b 集計の数字が改良前と同じ", async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await seed(page, { tasks: FIXTURE });
  await page.goto("/");
  await openTab(page, "stats");
  const sec = h => page.locator("#stats section.stat", { has: page.locator("h2", { hasText: h }) });
  await expect(sec("この7日間").locator(".big")).toHaveText("3回");
  await expect(sec("この7日間").locator(".note")).toContainText("合計：4回");
  await expect(sec("着手できた日").locator(".big")).toHaveText("3日連続");
  await expect(sec("嫌でも踏み出せた").locator(".big")).toHaveText("2回");
  await expect(sec("一手から完了まで").locator(".big")).toHaveText("1回");
  await expect(sec("よく使う一手").locator(".rank li")).toHaveText(["ファイルを開く2回"]);
});

test("Review Focus 5 確認用（/beta/）で操作しても本番の記録は変わらない", async ({ page }) => {
  await seed(page, { tasks: FIXTURE });
  await page.goto("/beta/");
  await page.locator("#title").fill("確認用の課題");
  await page.locator("#btnLater").click();
  await page.locator("#btnLaterSave").click();
  await expect(page.locator("#toast")).toContainText("登録しました");
  expect(await readTasks(page, "")).toEqual(FIXTURE);
  expect((await readTasks(page, "beta-")).map(t => t.title)).toEqual(["確認用の課題"]);
});
