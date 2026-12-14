import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
export const { at, NOW, FIXTURE } = require("../fixture.cjs");

// 最初に開いたときだけ localStorage に記録を入れる（再読み込みでは入れ直さない）
export async function seed(page, { tasks = [], stepTemplates, hiddenRoutines, prefix = "" } = {}) {
  await page.addInitScript(({ tasks, stepTemplates, hiddenRoutines, prefix }) => {
    if (sessionStorage.getItem("__seeded")) return;
    localStorage.setItem(prefix + "tasks", JSON.stringify(tasks));
    if (stepTemplates) localStorage.setItem(prefix + "stepTemplates", JSON.stringify(stepTemplates));
    if (hiddenRoutines) localStorage.setItem(prefix + "hiddenRoutines", JSON.stringify(hiddenRoutines));
    sessionStorage.setItem("__seeded", "1");
  }, { tasks, stepTemplates, hiddenRoutines, prefix });
}
export async function readTasks(page, prefix = "") {
  return page.evaluate(p => JSON.parse(localStorage.getItem(p + "tasks") || "[]"), prefix);
}
export async function openTab(page, name) {
  await page.locator(`.tabs button[data-tab="${name}"]`).click();
}
