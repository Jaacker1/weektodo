const bridge = typeof window !== "undefined" ? window.weekToDo : null;

export function isElectron() {
  return Boolean(bridge && bridge.isElectron);
}

const noop = () => {};

const webFallback = {
  isElectron: false,
  showCurrentWindow: noop,
  isWindowVisible: () => Promise.resolve(false),
  matchOpenOnStartup: noop,
  setOpenOnStartup: noop,
  setRunInBackground: noop,
  setTrayContextMenuLabel: noop,
  setDarkTrayIcon: noop,
  clearConfig: noop,
  openExternal: (url) => {
    if (typeof window !== "undefined" && typeof url === "string") {
      window.open(url, "_blank", "noopener");
    }
  },
  onInitialChecks: noop,
  removeInitialChecksListener: noop,
};

export default bridge || webFallback;
