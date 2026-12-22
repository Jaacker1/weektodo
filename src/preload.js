import { contextBridge, ipcRenderer } from "electron";

let initialChecksListener = null;

const api = {
  isElectron: true,
  showCurrentWindow: () => ipcRenderer.send("show-current-window"),
  isWindowVisible: () => ipcRenderer.sendSync("is-windows-visible") === true,
  matchOpenOnStartup: (enabled) => ipcRenderer.send("match-open-on-startup", Boolean(enabled)),
  setOpenOnStartup: (enabled) => ipcRenderer.send("set-open-on-startup", Boolean(enabled)),
  setRunInBackground: (enabled) => ipcRenderer.send("set-run-in-background", Boolean(enabled)),
  setTrayContextMenuLabel: (labels) => {
    if (!labels || typeof labels !== "object") return;
    ipcRenderer.send("set-tray-context-menu-label", {
      open: labels.open == null ? "" : String(labels.open),
      quit: labels.quit == null ? "" : String(labels.quit),
    });
  },
  setDarkTrayIcon: (enabled) => ipcRenderer.send("set-dark-tray-icon", Boolean(enabled)),
  clearConfig: () => ipcRenderer.send("clear-config"),
  openExternal: (url) => {
    if (typeof url === "string") ipcRenderer.send("open-external", url);
  },
  onInitialChecks: (callback) => {
    if (typeof callback !== "function") return;
    if (initialChecksListener) ipcRenderer.removeListener("initial-checks", initialChecksListener);
    initialChecksListener = () => callback();
    ipcRenderer.on("initial-checks", initialChecksListener);
  },
  removeInitialChecksListener: () => {
    if (!initialChecksListener) return;
    ipcRenderer.removeListener("initial-checks", initialChecksListener);
    initialChecksListener = null;
  },
};

contextBridge.exposeInMainWorld("weekToDo", api);
