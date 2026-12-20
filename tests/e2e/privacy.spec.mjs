import { test, expect } from "@playwright/test";
import { openTab } from "./helpers.mjs";

const SECRET = "ZZ秘密の課題ZZ";
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

test("AC-90b 記録をスマホの外へ送らない", async ({ page, context }) => {
  const requests = [];
  await context.route(u => FONT_HOSTS.includes(u.hostname), r => r.fulfill({ body: "" }));
  page.on("request", r => requests.push({ url: r.url(), method: r.method(), body: r.postData() || "" }));

  await page.goto("/");
  await page.locator("#title").fill(SECRET);
  await page.locator("#more summary").click();
  await page.locator("#firstStep").fill(SECRET + "の一手");
  await page.locator("#btnDrop").click();
  await openTab(page, "list");
  await page.locator("#btnStepStart").click();
  await page.locator("#sheetClose").click();
  await page.locator("#doing .task-head").first().click();
  await page.locator("#doing button.go", { hasText: "完了した" }).click();
  await openTab(page, "stats");
  await page.locator("#exportBtn").click();
  await expect(page.locator("#exportText")).not.toHaveValue("");

  const outside = requests.filter(r => { const h = new URL(r.url).hostname; return h !== "localhost" && !FONT_HOSTS.includes(h); });
  expect(outside).toEqual([]);
  expect(requests.filter(r => r.method !== "GET")).toEqual([]);
  for (const r of requests) {
    expect(decodeURIComponent(r.url)).not.toContain(SECRET);
    expect(r.body).not.toContain(SECRET);
  }
});

test("AC-12d 通知がオンでも課題を外へ送らない", async ({ page, context }) => {
  const requests = [];
  await context.route(u => FONT_HOSTS.includes(u.hostname), r => r.fulfill({ body: "" }));
  page.on("request", r => requests.push({ url: r.url(), method: r.method(), body: r.postData() || "" }));
  await page.addInitScript(() => { window.open = () => null; });
  await page.goto("/");
  await openTab(page, "stats");
  await page.locator("#notifyToggle").check();
  await openTab(page, "start");
  await page.locator("#title").fill(SECRET);
  await page.locator("#more summary").click();
  await page.locator("#startable button", { hasText: "1時間後" }).click();
  await page.locator("#btnDrop").click();
  await openTab(page, "list");
  const outside = requests.filter(r => { const h = new URL(r.url).hostname; return h !== "localhost" && !FONT_HOSTS.includes(h); });
  expect(outside).toEqual([]);
  for (const r of requests) { expect(decodeURIComponent(r.url)).not.toContain(SECRET); expect(r.body).not.toContain(SECRET); }
});
