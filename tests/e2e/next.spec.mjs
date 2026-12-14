import { test, expect } from "@playwright/test";
import { seed, readTasks, openTab } from "./helpers.mjs";

const T = new Date(2026, 11, 15, 12, 0).getTime();
const tomorrow = new Date(2026, 11, 16, 23, 59).getTime();
const task = (id, extra) => ({ id, title: "課題" + id, firstStep: null, yaranakyaAt: T - 3600000, startableAt: T - 3600000, chakushuAt: null, ...extra });

test("AC-04a 次はこれは1件だけ、ほかはたたむ", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await seed(page, { tasks: [task("1"), task("2"), task("3")] });
  await page.goto("/");
  await openTab(page, "list");
  await expect(page.locator("#nextBox .next-card")).toHaveCount(1);
  await expect(page.locator("#otherCount")).toHaveText("2");
  await expect(page.locator("#list")).toBeHidden();
});

test("AC-04b カードに締め切り・一手・リンク", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await seed(page, { tasks: [task("1", { deadline: tomorrow, firstStep: "ファイルを開く", link: "https://classroom.google.com/c/1" })] });
  await page.goto("/");
  await openTab(page, "list");
  const card = page.locator("#nextBox .next-card");
  await expect(card.locator(".next-due")).toHaveText("締切 明日");
  await expect(card.locator(".next-step")).toHaveText("ファイルを開く");
  await expect(card.locator(".next-link")).toHaveText("classroom.google.com");
  await expect(card.locator("#btnOpenLink")).toBeVisible();
});

test("AC-05a 一手が空ならテンプレ1タップで決めて始められる", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await seed(page, { tasks: [task("1")] });
  await page.goto("/");
  await openTab(page, "list");
  const card = page.locator("#nextBox .next-card");
  await expect(card.locator(".step-pick button")).toHaveText(["ファイルを開く", "タイトルだけ書く", "1つだけ書き出す", "5分だけ集中", "前回の振り返りをする", "資料を1ページ読む"]);
  await expect(card.locator("#btnOpenLink")).toHaveCount(0);
  await card.locator(".step-pick button", { hasText: "タイトルだけ書く" }).click();
  await expect.poll(async () => (await readTasks(page))[0].firstStep).toBe("タイトルだけ書く");
  await expect(card.locator(".next-step")).toHaveText("タイトルだけ書く");
  await expect(card.locator("#btnStepStart")).toBeEnabled();
});

test("Final 2 保存されたリンクが http/https でなければ、リンクもボタンも出さない", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await seed(page, { tasks: [task("1", { firstStep: "ファイルを開く", link: "javascript:alert(1)" })] });
  await page.goto("/");
  await openTab(page, "list");
  const card = page.locator("#nextBox .next-card");
  await expect(card.locator(".next-step")).toBeVisible();
  await expect(card.locator(".next-link")).toHaveCount(0);
  await expect(card.locator("#btnOpenLink")).toHaveCount(0);
});
