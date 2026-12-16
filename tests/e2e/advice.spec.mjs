import { test, expect } from "@playwright/test";
import { seed, openTab, NOW } from "./helpers.mjs";

test("時間がなかったのヒントは、今の画面にあるものだけを案内する", async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await seed(page, { tasks: [{ id: "a", title: "課題", firstStep: "Wordを開く", yaranakyaAt: NOW - 7200000, startableAt: NOW - 7200000, chakushuAt: NOW - 3600000, reasons: ["時間がなかった"] }] });
  await page.goto("/");
  await openTab(page, "stats");
  const advice = page.locator(".advice");
  await expect(advice).toHaveText("時間がない日は、2分でできる一手だけにしよう。今日は無理なら、放り込むときに「いつから取り掛かれる？」で時刻を決めておくと、その時刻に「次はこれ」に出ます。");
  await expect(page.locator("main")).not.toContainText("今はできない");
});
