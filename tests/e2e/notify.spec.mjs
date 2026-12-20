import { test, expect } from "@playwright/test";
import { seed, readTasks, openTab } from "./helpers.mjs";

const T = new Date(2026, 11, 18, 15, 0).getTime();
// ショートカットを開く代わりに、開こうとした URL を貯める
async function stubOpen(page) {
  await page.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null; }; });
}
const opened = page => page.evaluate(() => window.__opened.filter(u => u.startsWith("shortcuts://")));
const payloadOf = u => JSON.parse(decodeURIComponent(u.split("&text=")[1]));
async function turnOn(page) {
  await openTab(page, "stats");
  await page.locator("#notifyToggle").check();
  await openTab(page, "start");
}
async function dropWith(page, title, step, startLabel) {
  await page.locator("#title").fill(title);
  await page.locator("#more summary").click();
  if (step) await page.locator("#firstStep").fill(step);
  await page.locator("#startable button", { hasText: startLabel }).click();
  await page.locator("#btnDrop").click();
}
const iso = ms => { const d = new Date(ms), p = n => String(n).padStart(2, "0");
  const o = -d.getTimezoneOffset(), a = Math.abs(o);
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:00${o >= 0 ? "+" : "-"}${p(Math.floor(a / 60))}:${p(a % 60)}`; };

test("AC-12c 通知を使うがオフなら呼ばない（最初はオフ）", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await stubOpen(page);
  await page.goto("/");
  await dropWith(page, "英語", null, "1時間後");
  await expect.poll(async () => (await readTasks(page)).length).toBe(1);
  expect(await opened(page)).toEqual([]);
  await openTab(page, "stats");
  await expect(page.locator("#notifyToggle")).not.toBeChecked();
});

test("AC-12b 時刻を選ぶと題名・時刻・アドレスだけを渡す", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await stubOpen(page);
  await page.goto("/");
  await turnOn(page);
  await dropWith(page, "英語", "教科書を開く", "1時間後");
  await expect.poll(async () => (await opened(page)).length).toBe(1);
  const [u] = await opened(page);
  const origin = await page.evaluate(() => location.origin + location.pathname);
  expect(payloadOf(u)).toEqual({ title: "英語：教科書を開く", at: iso(T + 3600000), url: origin });
});

test("AC-12b 時刻なし・今やるでは呼ばない", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await stubOpen(page);
  await page.goto("/");
  await turnOn(page);
  await dropWith(page, "英語", null, "今から");
  await expect.poll(async () => (await readTasks(page)).length).toBe(1);
  await page.locator("#title").fill("数学");
  await page.locator("#btnNowStart").click();
  await expect(page.locator("#sheet")).toBeVisible();
  expect(await opened(page)).toEqual([]);
});

test("Review Focus 3 過ぎた時刻指定は翌日で渡す", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await stubOpen(page);
  await page.goto("/");
  await turnOn(page);
  await page.locator("#title").fill("英語");
  await page.locator("#more summary").click();
  await page.locator("#startable button", { hasText: "時刻指定" }).click();
  await page.locator("#startTime").fill("09:00");
  await page.locator("#btnDrop").click();
  await expect.poll(async () => (await opened(page)).length).toBe(1);
  expect(payloadOf((await opened(page))[0]).at).toBe(iso(new Date(2026, 11, 19, 9, 0).getTime()));
});

test("AC-18b 途中でやめると、その時刻でショートカットを呼ぶ", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await stubOpen(page);
  await seed(page, { tasks: [{ id: "d1", title: "統計", firstStep: "問1を読む", link: null, yaranakyaAt: T - 7200000,
    startableAt: T - 7200000, chakushuAt: T - 3600000, iyasa: 2, deadline: null, weight: null, lookedAt: null }] });
  await page.addInitScript(k => localStorage.setItem(k, "1"), "notify");
  await page.goto("/");
  await openTab(page, "list");
  await page.locator("#doing .task-head").first().click();
  await page.locator("#doing button", { hasText: "途中でやめる" }).click();
  await page.locator("#doing button", { hasText: "30分後" }).click();
  await expect.poll(async () => (await opened(page)).length).toBe(1);
  expect(payloadOf((await opened(page))[0])).toMatchObject({ title: "統計：問1を読む", at: iso(T + 1800000) });
});
