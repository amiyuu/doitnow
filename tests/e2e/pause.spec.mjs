import { test, expect } from "@playwright/test";
import { seed, readTasks, openTab } from "./helpers.mjs";

const T = new Date(2026, 11, 18, 15, 0).getTime();
const doingTask = (extra = {}) => ({ id: "d1", title: "統計の課題", firstStep: "問1を読む", link: null,
  yaranakyaAt: T - 7200000, startableAt: T - 7200000, chakushuAt: T - 3600000, iyasa: 2, deadline: null, weight: null, lookedAt: null, ...extra });

test("AC-18a 途中でやめると途中の印で外れ、その時刻に次はこれの候補になる", async ({ page }) => {
  await page.clock.install({ time: T });
  await seed(page, { tasks: [doingTask()] });
  await page.goto("/");
  await openTab(page, "list");
  await page.locator("#doing .task-head").first().click();
  await page.locator("#doing button", { hasText: "途中でやめる" }).click();
  await page.locator("#doing button", { hasText: "1時間後" }).click();
  await expect(page.locator("#doing .task")).toHaveCount(0);
  const [t] = await readTasks(page);
  // 時計は進むので、押した時刻（T の直後）からの差で確かめる
  expect(t.pausedAt - T).toBeGreaterThanOrEqual(0);
  expect(t.pausedAt - T).toBeLessThan(60000);
  expect(t.chakushuAt).toBe(T - 3600000);
  expect(Math.abs(t.startableAt - (T + 3600000))).toBeLessThan(60000);
  await page.clock.fastForward("02:00:00");
  await page.reload();
  await openTab(page, "list");
  await expect(page.locator("#nextBox")).toContainText("統計の課題");
  await expect(page.locator("#nextBox")).toContainText("途中");
});

test("AC-18c 始め直すと取り組み中に戻り、二重に数えない", async ({ page }) => {
  await page.clock.install({ time: T });
  await seed(page, { tasks: [doingTask({ pausedAt: T - 1800000, startableAt: T - 60000 })] });
  await page.goto("/");
  await openTab(page, "stats");
  const before = await page.locator("#stats .stat .big").first().innerText();
  await openTab(page, "list");
  await page.locator("#btnStepStart").click();
  await expect(page.locator("#sheet")).toBeHidden();
  await expect(page.locator("#doing .task")).toHaveCount(1);
  const [t] = await readTasks(page);
  expect(t.pausedAt).toBeUndefined();
  expect(t.chakushuAt).toBe(T - 3600000);
  await openTab(page, "stats");
  expect(await page.locator("#stats .stat .big").first().innerText()).toBe(before);
});

test("Review Focus 2 途中の課題のリンクを開いて「始めた？」→はい で、始めた時刻はそのまま", async ({ page }) => {
  await page.clock.install({ time: T });
  await seed(page, { tasks: [doingTask({ link: "https://example.com/s", pausedAt: T - 1800000, startableAt: T - 60000 })] });
  await page.addInitScript(() => { window.open = () => null; });
  await page.goto("/");
  await openTab(page, "list");
  await page.locator("#btnOpenLink").click();
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.locator("#confirmSheet")).toBeVisible();
  await page.locator("#confirmYes").click();
  await expect.poll(async () => (await readTasks(page))[0].pausedAt).toBeUndefined();
  const [t] = await readTasks(page);
  expect(t.chakushuAt).toBe(T - 3600000);
});

test("同じ名前の途中の課題を「今やる」でも、始めた時刻はそのまま", async ({ page }) => {
  await page.clock.install({ time: T });
  await seed(page, { tasks: [doingTask({ pausedAt: T - 1800000, startableAt: T + 3600000 })] });
  await page.goto("/?now=" + encodeURIComponent("統計の課題"));
  await expect.poll(async () => (await readTasks(page))[0].pausedAt).toBeUndefined();
  const ts = await readTasks(page);
  expect(ts.length).toBe(1);
  expect(ts[0].chakushuAt).toBe(T - 3600000);
  // 嫌さはもう一度聞かない
  await expect(page.locator("#sheet")).toBeHidden();
  await expect(page.locator("#toast")).toContainText("続き");
});

test("途中でやめる → 時刻指定で過ぎた時刻なら翌日", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 18, 18, 0));
  await seed(page, { tasks: [doingTask()] });
  await page.goto("/");
  await openTab(page, "list");
  await page.locator("#doing .task-head").first().click();
  await page.locator("#doing button", { hasText: "途中でやめる" }).click();
  await page.locator("#doing .pause-choices input").fill("09:00");
  await page.locator("#doing button", { hasText: "この時刻にする" }).click();
  await expect.poll(async () => (await readTasks(page))[0].startableAt).toBe(new Date(2026, 11, 19, 9, 0).getTime());
});
