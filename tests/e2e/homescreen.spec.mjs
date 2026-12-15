import { test, expect } from "@playwright/test";

// 補助テスト：本番の判定は iPhone で人が確認（AC-10a）
test("AC-10a 補助 アプリ情報とアイコンが読める", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const res = await request.get("/" + href);
  expect(res.status()).toBe(200);
  const m = await res.json();
  expect(m.short_name).toBe("すぐ始める");
  expect(m.display).toBe("browser"); // Safari で開く（Siri・共有の入口と保存場所をそろえる）
  for (const i of m.icons) expect((await request.get("/" + i.src)).status(), i.src).toBe(200);
  const touch = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
  expect((await request.get("/" + touch)).status()).toBe(200);
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute("content", "すぐ始める");
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveCount(0);
});
