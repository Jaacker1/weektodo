"use strict";

import { app, BrowserWindow, Menu, Tray, ipcMain, nativeImage, shell } from "electron";
import path from "node:path";
import { pathToFileURL } from "node:url";
import AutoLaunch from "auto-launch";
import config from "./mainConfig";

const gotTheLock = app.requestSingleInstanceLock();

let mainWindow = null;
var tray = null;
var trayContextMenu = null;
var trayMenuTemplate = null;
var SplashScreenIsHidden = true;

const publicDir = path.join(__dirname, "../../public");
const rendererDevUrl = process.env.ELECTRON_RENDERER_URL;
const rendererIndexPath = path.join(__dirname, "../renderer/index.html");
const rendererEntryUrl = rendererDevUrl || pathToFileURL(rendererIndexPath).toString();

function isAllowedExternalUrl(url) {
  if (typeof url !== "string" || url.length > 2048) return false;
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:" || protocol === "mailto:";
  } catch (e) {
    return false;
  }
}

function openExternalUrl(url) {
  if (!isAllowedExternalUrl(url)) return;
  shell.openExternal(url).catch(() => {});
}

function isInternalUrl(url) {
  if (typeof url !== "string") return false;
  if (rendererDevUrl) {
    try {
      return new URL(url).origin === new URL(rendererDevUrl).origin;
    } catch (e) {
      return false;
    }
  }
  return url === rendererEntryUrl || url.startsWith(`${rendererEntryUrl}#`) || url.startsWith(`${rendererEntryUrl}?`);
}

function isTrustedSender(event) {
  return Boolean(mainWindow && !mainWindow.isDestroyed() && event.sender === mainWindow.webContents);
}

function registerIpcHandlers() {
  const handlers = {
    "show-current-window": showCurrentWindow,
    "match-open-on-startup": matchOpenOnStartup,
    "set-open-on-startup": setOpenOnStartup,
    "set-run-in-background": setRunInBackground,
    "set-tray-context-menu-label": setTrayContextMenuLabel,
    "set-dark-tray-icon": setDarkTrayIcon,
    "clear-config": clearConfig,
  };

  Object.entries(handlers).forEach(([channel, handler]) => {
    ipcMain.on(channel, (event, ...args) => {
      if (!isTrustedSender(event)) return;
      handler(event, ...args);
    });
  });

  ipcMain.on("open-external", (event, url) => {
    if (!isTrustedSender(event)) return;
    openExternalUrl(url);
  });

  ipcMain.handle("is-windows-visible", (event) => {
    if (!isTrustedSender(event)) return false;
    const win = BrowserWindow.fromWebContents(event.sender);
    return Boolean(win && !win.isDestroyed() && win.isVisible());
  });
}

async function createWindow() {
  let opts = {
    minWidth: 1000,
    minHeight: 600,
    show: !config.get("runInBackground"),
    icon: path.join(publicDir, "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  };

  Object.assign(opts, config.get("winBounds"));

  mainWindow = new BrowserWindow(opts);
  mainWindow.removeMenu();

  mainWindow.webContents.setWindowOpenHandler((details) => {
    openExternalUrl(details.url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (isInternalUrl(url)) return;
    event.preventDefault();
    openExternalUrl(url);
  });

  mainWindow.webContents.on("will-redirect", (event, url) => {
    if (isInternalUrl(url)) return;
    event.preventDefault();
    openExternalUrl(url);
  });

  if (typeof config.get("runInBackground") == "undefined") {
    config.set("runInBackground", true);
  }

  mainWindow.on("close", function (event) {
    if (!app.isQuiting) {
      event.preventDefault();
      config.set("winBounds", mainWindow.getBounds());
      config.set("isMaximized", mainWindow.isMaximized());
      if (config.get("runInBackground")) {
        hideWindow(mainWindow);
      } else {
        closeApp();
      }
    }

    return false;
  });

  mainWindow.on("restore", function () {
    setTimeout(() => hideSplashScreen(mainWindow), 4500);
  });

  if (rendererDevUrl) {
    // Load the Vite dev server URL in development mode.
    await mainWindow.loadURL(rendererDevUrl);
    if (!process.env.IS_TEST) mainWindow.webContents.openDevTools();
  } else {
    await mainWindow.loadFile(rendererIndexPath);
  }
}

if (!gotTheLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      } else {
        if (config.get("isMaximized")) mainWindow.maximize();
      }
      showWindow(mainWindow);
    } else {
      createWindow();
    }
    setTimeout(() => hideSplashScreen(mainWindow), 5000);
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (app.dock && !app.dock.isVisible()) {
      showWindow(mainWindow);
    }
  });

  app.on("ready", async () => {
    registerIpcHandlers();
    createTray();
    createWindow();
  });

  if (!app.isPackaged) {
    if (process.platform === "win32") {
      process.on("message", (data) => {
        if (data === "graceful-exit") {
          app.quit();
        }
      });
    } else {
      process.on("SIGTERM", () => {
        app.quit();
      });
    }
  }
}

function hideSplashScreen(win = mainWindow) {
  if (!win || win.isDestroyed() || win.webContents.isDestroyed()) return;
  win.webContents
    .executeJavaScript(
      "if(document.getElementById('splashScreen')) document.getElementById('splashScreen').classList.add('hiddenSplashScreen');"
    )
    .catch(() => {});
}

function showCurrentWindow(event) {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;
  if (config.get("isMaximized")) win.maximize();
  showWindow(win);
}

function getAutoLauncher() {
  return new AutoLaunch({
    name: "WeekToDo Planner",
    path: app.getPath("exe"),
  });
}

async function setOpenOnStartup(event, openOnStartup) {
  if (typeof openOnStartup !== "boolean") return;
  try {
    const autoLauncher = getAutoLauncher();
    if (openOnStartup) {
      await autoLauncher.enable();
    } else {
      await autoLauncher.disable();
    }
  } catch (error) {
    console.error("Failed to update launch on startup setting", error);
  }
}

function clearConfig() {
  config.set("runInBackground", true);
}

function setRunInBackground(event, runInBackground) {
  if (typeof runInBackground !== "boolean") return;
  config.set("runInBackground", runInBackground);
}

function setDarkTrayIcon(event, darkTrayIcon) {
  if (typeof darkTrayIcon !== "boolean") return;
  config.set("darkTrayIcon", darkTrayIcon);
  if (tray) tray.setImage(createTrayIconPath());
}

function setTrayContextMenuLabel(event, labels) {
  if (!labels || typeof labels.open !== "string" || typeof labels.quit !== "string") return;
  const openLabel = labels.open.slice(0, 100);
  const quitLabel = labels.quit.slice(0, 100);
  config.set("openLabel", openLabel);
  config.set("quitLabel", quitLabel);
  if (!trayMenuTemplate || !tray) return;
  trayMenuTemplate[0].label = openLabel;
  trayMenuTemplate[1].label = quitLabel;
  const menu = Menu.buildFromTemplate(trayMenuTemplate);
  tray.setContextMenu(menu);
}

async function matchOpenOnStartup(event, openOnStartup) {
  if (typeof openOnStartup !== "boolean") return;
  try {
    const autoLauncher = getAutoLauncher();
    const isEnabled = await autoLauncher.isEnabled();
    if (openOnStartup !== isEnabled) {
      if (openOnStartup) {
        await autoLauncher.enable();
      } else {
        await autoLauncher.disable();
      }
    }
  } catch (error) {
    console.error("Failed to match launch on startup setting", error);
  }
}

function showWindow(win) {
  if (!win || win.isDestroyed()) return;
  if (process.platform === "darwin") app.dock.show();
  win.show();
  if (SplashScreenIsHidden) {
    SplashScreenIsHidden = false;
    setTimeout(function () {
      if (!win.isDestroyed() && !win.webContents.isDestroyed()) {
        win.webContents.send("initial-checks");
      }
    }, 4000);
  }
}

function hideWindow(window) {
  window.hide();
  if (process.platform === "darwin") app.dock.hide();
}

function closeApp() {
  app.isQuiting = true;
  config.set("winBounds", mainWindow.getBounds());
  config.set("isMaximized", mainWindow.isMaximized());
  app.quit();
}

function createTray() {
  if (!config.get("darkTrayIcon")) {
    config.set("darkTrayIcon", false);
  }

  var iconPath = createTrayIconPath();
  tray = new Tray(iconPath);

  if (!config.get("openLabel")) {
    config.set("openLabel", "Open");
    config.set("quitLabel", "Quit");
  }

  trayMenuTemplate = [
    {
      label: config.get("openLabel"),
      click() {
        if (config.get("isMaximized")) mainWindow.maximize();
        showWindow(mainWindow);
        setTimeout(() => hideSplashScreen(mainWindow), 5000);
      },
    },
    {
      label: config.get("quitLabel"),
      click() {
        app.isQuiting = true;
        config.set("winBounds", mainWindow.getBounds());
        config.set("isMaximized", mainWindow.isMaximized());
        app.quit();
      },
    },
  ];

  trayContextMenu = Menu.buildFromTemplate(trayMenuTemplate);
  tray.setToolTip("WeekToDo Planner");
  tray.setContextMenu(trayContextMenu);
  tray.on("click", () => {
    tray.popUpContextMenu();
  });
}

function createTrayIconPath() {
  const darkPrefix = config.get("darkTrayIcon") ? "Dark" : "";

  var iconPath;
  if (process.platform === "win32") {
    app.setAppUserModelId("WeekToDo");
    iconPath = path.join(publicDir, `trayIcon${darkPrefix}.ico`);
  } else if (process.platform === "darwin") {
    iconPath = nativeImage.createFromPath(path.join(publicDir, `trayIcon${darkPrefix}.png`));
  } else {
    iconPath = path.join(publicDir, `trayIcon${darkPrefix}@3x.png`);
  }
  return iconPath;
}
