import { test, expect } from "@playwright/test";

// 「＋ 一手・リンク・締め切りも書く」の中は、開閉の部品をはさむので box-sizing の inherit が途切れる
test("日付・時刻の欄がカードからはみ出さず、余計に高くならない", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more summary").click();
  await page.locator('#startable button[data-v="custom"]').click();
  await page.locator('#due button[data-v="date"]').click();
  const row = await page.locator("#due").boundingBox();
  for (const id of ["#startTime", "#dueDate"]) {
    const box = await page.locator(id).boundingBox();
    expect(box.x + box.width, `${id} の右端`).toBeLessThanOrEqual(row.x + row.width + 0.5);
    expect(box.height, `${id} の高さ`).toBeLessThan(60);
  }
});
