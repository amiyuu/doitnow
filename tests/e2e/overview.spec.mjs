import { test, expect } from "@playwright/test";
import { seed, openTab } from "./helpers.mjs";

const T = new Date(2026, 11, 15, 12, 0).getTime();
const d18 = new Date(2026, 11, 18, 23, 59).getTime();
const d20 = new Date(2026, 11, 20, 23, 59).getTime();
const task = (id, extra) => ({ id, title: "課題" + id, firstStep: null, yaranakyaAt: T - 3600000, startableAt: T - 3600000, chakushuAt: null, ...extra });
const TASKS = [task("1", { deadline: d18 }), task("2", { deadline: d20 }), task("3"), task("4", { chakushuAt: T - 60000 })];

test("AC-16a ほかの課題は1行ずつ、課題名と締め切りだけ", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await seed(page, { tasks: TASKS });
  await page.goto("/");
  await openTab(page, "list");
  await expect(page.locator("#nextBox .next-title")).toHaveText("課題1");
  await page.locator("#otherToggle").click();
  const rows = page.locator("#list > li");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toHaveText(/課題2\s*締切 12\/20/);
  await expect(rows.nth(1)).toHaveText(/^\s*課題3\s*$/);
  await rows.nth(0).locator(".task-head").click();
  await expect(rows.nth(0).locator("#btnStepStart, .task-body")).not.toHaveCount(0);
});

test("AC-16b 開いた・たたんだ状態を覚えておく", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await seed(page, { tasks: TASKS });
  await page.goto("/");
  await openTab(page, "list");
  await expect(page.locator("#list")).toBeHidden();
  await page.locator("#otherToggle").click();
  await expect(page.locator("#list")).toBeVisible();
  await page.reload();
  await openTab(page, "list");
  await expect(page.locator("#list")).toBeVisible();
  await page.locator("#otherToggle").click();
  await page.reload();
  await openTab(page, "list");
  await expect(page.locator("#list")).toBeHidden();
});

test("AC-16c 一覧をコピーで、残っている課題が優先度順にコピーされる", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.clock.setFixedTime(T);
  await seed(page, { tasks: TASKS });
  await page.goto("/");
  await openTab(page, "list");
  await page.locator("#copyList").click();
  await expect(page.locator("#toast")).toContainText("コピー");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toBe("・課題1（締切 12/18）\n・課題2（締切 12/20）\n・課題3");
});
