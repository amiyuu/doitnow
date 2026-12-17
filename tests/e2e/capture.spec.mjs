import { test, expect } from "@playwright/test";
import { seed, readTasks, openTab } from "./helpers.mjs";

const T = new Date(2026, 11, 15, 12, 0).getTime();

test("AC-01a 課題名だけ打って放り込める", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#title")).toBeInViewport();
  await page.locator("#title").fill("英語レポート");
  await page.locator("#btnDrop").click();
  await openTab(page, "list");
  await expect(page.locator("#nextBox")).toContainText("英語レポート");
});

test("AC-01b 課題名が空なら放り込めない", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#btnDrop")).toBeDisabled();
  await expect(page.locator("#btnNowStart")).toBeDisabled();
  await page.locator("#title").fill("   ");
  await expect(page.locator("#btnDrop")).toBeDisabled();
  await expect(page.locator("#btnNowStart")).toBeDisabled();
});

test("AC-01c 一手とリンクが空でも登録できる", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#more")).not.toHaveAttribute("open", "");
  await page.locator("#title").fill("フォーム記入");
  await page.locator("#btnDrop").click();
  await expect.poll(async () => (await readTasks(page)).length).toBe(1);
  const [t] = await readTasks(page);
  expect(t.firstStep).toBeNull();
  expect(t.link).toBeNull();
});

test("AC-08a 今やるでその場で着手", async ({ page }) => {
  await page.clock.setFixedTime(T);
  await page.goto("/");
  await page.locator("#title").fill("統計");
  await page.locator("#btnNowStart").click();
  await expect(page.locator("#sheet")).toBeVisible();
  const [t] = await readTasks(page);
  expect(t.chakushuAt).toBe(T);
  await page.locator("#sheetClose").click();
  await openTab(page, "list");
  await expect(page.locator("#doing")).toContainText("統計");
});

test("リンクは http/https だけ受け付ける", async ({ page }) => {
  await page.goto("/");
  await page.locator("#title").fill("英語");
  await page.locator("#more summary").click();
  await page.locator("#link").fill("javascript:alert(1)");
  await page.locator("#btnDrop").click();
  await expect(page.locator("#toast")).toContainText("http:// か https://");
  expect(await readTasks(page)).toEqual([]);
  await page.locator("#link").fill("https://classroom.google.com/c/1");
  await page.locator("#btnDrop").click();
  await expect.poll(async () => (await readTasks(page)).map(t => t.link)).toEqual(["https://classroom.google.com/c/1"]);
});

test("Review Focus 1 記号入りの課題名もそのまま表示される", async ({ page }) => {
  let dialog = false;
  page.on("dialog", d => { dialog = true; d.dismiss(); });
  const name = '<img src=x onerror=alert(1)>"';
  await page.goto("/");
  await page.locator("#title").fill(name);
  await page.locator("#btnDrop").click();
  await openTab(page, "list");
  await expect(page.locator("#nextBox .next-title")).toHaveText(name);
  expect(dialog).toBe(false);
});

test("AC-07a 候補を選ぶと前回のリンクと一手が入る", async ({ page }) => {
  await seed(page, { tasks: [
    { id: "a", title: "英語3", link: "https://a.example", firstStep: null, yaranakyaAt: 2, chakushuAt: 3 },
    { id: "b", title: "英語2", link: "https://old.example", firstStep: "ファイルを開く", yaranakyaAt: 1, chakushuAt: 2 },
  ] });
  await page.goto("/");
  await page.locator("#pickTitle").click();
  await page.locator("#titleList button.pick", { hasText: "英語4" }).click();
  await expect(page.locator("#title")).toHaveValue("英語4");
  await expect(page.locator("#more")).toHaveAttribute("open", "");
  await expect(page.locator("#link")).toHaveValue("https://a.example");
  await expect(page.locator("#firstStep")).toHaveValue("ファイルを開く");
});

test("AC-08b 放り込んである同じ名前で「今やる」を押すと、その課題を始めたことになる", async ({ page }) => {
  await page.goto("/");
  await page.locator("#title").fill("英語レポート");
  await page.locator("#btnDrop").click();
  await expect.poll(async () => (await readTasks(page)).length).toBe(1);
  await page.locator("#title").fill("英語レポート");
  await page.locator("#btnNowStart").click();
  await expect(page.locator("#sheet")).toBeVisible();
  const tasks = await readTasks(page);
  expect(tasks.length).toBe(1);
  expect(typeof tasks[0].chakushuAt).toBe("number");
});
