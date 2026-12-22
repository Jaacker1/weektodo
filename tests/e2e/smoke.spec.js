import { test, expect, _electron as electron } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import dayjs from "dayjs";

const projectRoot = process.cwd();
const activeTodo = (page) => page.locator("#todo-item-active");

async function selectTask(page, item) {
  await item.locator(".inline-todo-item").dispatchEvent("mouseenter");
  await expect(activeTodo(page)).toBeVisible();
}

async function launchApp(configHome) {
  const userDataDir = configHome || fs.mkdtempSync(path.join(os.tmpdir(), "weektodo-e2e-"));
  const app = await electron.launch({
    args: ["."],
    cwd: projectRoot,
    env: {
      ...process.env,
      XDG_CONFIG_HOME: userDataDir,
    },
    timeout: 30_000,
  });
  const page = await app.firstWindow({ timeout: 30_000 });
  await page.waitForLoadState("domcontentloaded");
  return { app, page, userDataDir };
}

async function closeApp(app, userDataDir, removeUserData = true) {
  try {
    await app
      .evaluate(({ app: electronApp }) => {
        electronApp.isQuiting = true;
        electronApp.quit();
      })
      .catch(() => {});
    await Promise.race([app.waitForEvent("close"), new Promise((resolve) => setTimeout(resolve, 3000))]);
    await Promise.race([app.close().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 3000))]);
  } finally {
    if (removeUserData && userDataDir) {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    }
  }
}

async function skipWelcomeAndWaitForSplash(page) {
  await page.waitForSelector(".new-todo-input");
  await page.waitForFunction(() => {
    const raw = localStorage.getItem("config");
    if (!raw) return false;
    try {
      return JSON.parse(raw).firstTimeOpen === true;
    } catch (error) {
      return false;
    }
  });
  await page.evaluate(() => {
    const config = JSON.parse(localStorage.getItem("config"));
    config.firstTimeOpen = false;
    localStorage.setItem("config", JSON.stringify(config));
  });
  await page.reload();
  await page.waitForLoadState("domcontentloaded");
  await expect(page.locator("#splashScreen")).toHaveCount(0, { timeout: 20_000 });
}

test("first-run welcome flow creates starter data", async () => {
  const { app, page, userDataDir } = await launchApp();

  try {
    const welcome = page.locator("#welcomeModal");
    await expect(welcome).toBeVisible({ timeout: 20_000 });

    for (const pane of ["#welcome-2", "#welcome-2-1", "#welcome-3", "#welcome-4"]) {
      await welcome.locator(".tab-pane.active .btn-footer button").last().click();
      await expect(page.locator(pane)).toHaveClass(/active/);
    }
    await welcome.locator(".tab-pane.active .btn-footer button").last().click();

    await expect(welcome).toBeHidden();
    await expect
      .poll(() => page.locator(".to-do-list li").count(), { timeout: 10_000 })
      .toBeGreaterThan(0);
    await expect.poll(() => page.locator(".to-do-list-container").count()).toBeGreaterThan(7);
  } finally {
    await closeApp(app, userDataDir);
  }
});

test("adds, completes, edits, deletes a task and persists it across restarts", async () => {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "weektodo-e2e-"));
  const first = await launchApp(userDataDir);
  const { app, page } = first;
  const today = dayjs().format("YYYYMMDD");
  const list = page.locator(`#list${today}`);

  try {
    await skipWelcomeAndWaitForSplash(page);
    const input = list.locator(".new-todo-input");
    await input.fill("Buy E2E milk");
    await input.press("Enter");

    const item = list.locator(".to-do-list li", { hasText: "Buy E2E milk" });
    await expect(item).toHaveCount(1);

    await selectTask(page, item);
    await activeTodo(page).locator(".item-text").click();
    await expect(item.locator(".item-text")).toHaveClass(/checked-todo/);
    await page.waitForTimeout(500);

    await selectTask(page, item);
    await activeTodo(page).locator(".todo-item-menu").click();
    const modal = page.locator("#toDoModal");
    await expect(modal).toBeVisible();

    await modal.locator(".todo-title").first().dblclick();
    const titleInput = modal.locator(".todo-title-input");
    await expect(titleInput).toBeVisible();
    await titleInput.fill("Buy E2E oat milk");
    await titleInput.press("Enter");
    await modal.locator(".close-modal").click();
    await expect(modal).toBeHidden();

    const editedItem = list.locator(".to-do-list li", { hasText: "Buy E2E oat milk" });
    await expect(editedItem).toHaveCount(1);
    await selectTask(page, editedItem);
    await activeTodo(page).locator(".todo-item-remove").click();
    await expect(editedItem).toHaveCount(0);

    await input.fill("Persist E2E task");
    await input.press("Enter");
    await expect(list.locator(".to-do-list li", { hasText: "Persist E2E task" })).toHaveCount(1);
    await page.waitForTimeout(500);
  } finally {
    await closeApp(app, null, false);
  }

  const second = await launchApp(userDataDir);
  try {
    const secondPage = second.page;
    // The app starts in the background by default; simulate the user bringing it back from the tray.
    await second.app.evaluate(({ app: electronApp }) => electronApp.emit("second-instance"));
    await expect(secondPage.locator("#splashScreen")).toHaveClass(/hiddenSplashScreen/, { timeout: 15_000 });
    const persisted = secondPage.locator(`#list${today} .to-do-list li`, { hasText: "Persist E2E task" });
    await expect(persisted).toHaveCount(1);
    await expect(secondPage.locator(`#list${today} .to-do-list li`, { hasText: "Buy E2E oat milk" })).toHaveCount(0);
  } finally {
    await closeApp(second.app, userDataDir);
  }
});

test("creates a custom list and adds a task to it", async () => {
  const { app, page, userDataDir } = await launchApp();

  try {
    await skipWelcomeAndWaitForSplash(page);

    await page.locator(".side-bar .bi-clipboard-plus").click();
    const newListHeaderInput = page.locator(".to-do-list-container").last().locator(".custom-todo-input");
    await expect(newListHeaderInput).toBeVisible();
    await newListHeaderInput.fill("Projects");
    await newListHeaderInput.press("Enter");

    const customList = page.locator(".to-do-list-container").last();
    await expect(customList.locator("h4")).toHaveText("Projects");
    const input = customList.locator(".new-todo-input");
    await input.fill("Custom E2E task");
    await input.press("Enter");

    await expect(page.locator(".to-do-list-container").last().locator(".to-do-list li", { hasText: "Custom E2E task" })).toHaveCount(1);
  } finally {
    await closeApp(app, userDataDir);
  }
});
