// ホーム画面のアイコン（「始」の1文字）を、ブラウザで描いて PNG に書き出す
// 使い方：node scripts/make-icons.mjs
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

mkdirSync("icons", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [180, 192, 512]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0"><div style="width:${size}px;height:${size}px;background:#F5C518;display:flex;align-items:center;justify-content:center;
    font:700 ${Math.round(size * 0.62)}px 'Hiragino Maru Gothic ProN','Hiragino Sans',sans-serif;color:#1F2A44">始</div></body>`);
  await page.screenshot({ path: `icons/icon-${size}.png` });
}
await browser.close();
console.log("icons/ に 180・192・512 のアイコンを作りました");
