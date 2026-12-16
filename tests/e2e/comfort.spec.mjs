import { test, expect } from "@playwright/test";
import { seed, openTab, FIXTURE, NOW } from "./helpers.mjs";

// 補助テスト：本番の判定は iPhone で人が確認（AC-09a〜c）
test("AC-09a 補助 ボタンは二度押しで拡大されない設定", async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await seed(page, { tasks: FIXTURE });
  await page.goto("/");
  for (const tab of ["start", "list", "stats"]) {
    await openTab(page, tab);
    const bad = await page.evaluate(() => [...document.querySelectorAll("button")]
      .filter(b => b.offsetParent && getComputedStyle(b).touchAction !== "manipulation").map(b => b.textContent.trim()));
    expect(bad, tab).toEqual([]);
  }
});

test("AC-09b 補助 入力欄は16px以上で、フォーカスしても画面内", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more summary").click();
  await page.locator("#bulkOpen").click();
  const small = await page.evaluate(() => [...document.querySelectorAll("input, textarea")]
    .filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id || e.type));
  expect(small).toEqual([]);
  await page.locator("#title").focus();
  await expect(page.locator("#title")).toBeInViewport();
});

test("言葉：タブと主なボタンに「着手」「やらなきゃに登録」を使わない", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".tabs")).toHaveText(/放り込む[\s\S]*次はこれ[\s\S]*集計/);
  const text = await page.locator("#tab-start").innerText();
  expect(text).not.toMatch(/着手|やらなきゃに登録/);
});
