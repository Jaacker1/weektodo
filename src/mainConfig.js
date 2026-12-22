import { app } from "electron";
import fs from "node:fs";
import path from "node:path";

let cache = null;

function configPath() {
  return path.join(app.getPath("userData"), "config.json");
}

function load() {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(fs.readFileSync(configPath(), "utf8"));
    cache = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    cache = {};
  }
  return cache;
}

function persist() {
  try {
    const file = configPath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tempFile = `${file}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(cache, null, 2), "utf8");
    fs.renameSync(tempFile, file);
  } catch (error) {
    console.error("Failed to persist main process config", error);
  }
}

export default {
  get(key) {
    return load()[key];
  },
  set(key, value) {
    load()[key] = value;
    persist();
  },
};
