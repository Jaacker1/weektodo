import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { i18n } from "../src/i18n";

const languagesDir = path.resolve(process.cwd(), "src/assets/languages");

function flattenKeys(value, prefix = "") {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return [prefix];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key)
  );
}

function readLanguage(file) {
  return JSON.parse(fs.readFileSync(path.join(languagesDir, file), "utf-8"));
}

const languageFiles = fs
  .readdirSync(languagesDir)
  .filter((file) => file.endsWith(".json"))
  .sort();

const baseKeys = new Set(flattenKeys(readLanguage("en.json")));

describe("translations", () => {
  it("uses English as the fallback locale", () => {
    expect(i18n.global.fallbackLocale.value).toBe("en");
  });

  it("has an English base language file", () => {
    expect(languageFiles).toContain("en.json");
  });

  it.each(languageFiles)("%s has the same keys as en.json", (file) => {
    const keys = new Set(flattenKeys(readLanguage(file)));
    const missing = [...baseKeys].filter((key) => !keys.has(key)).sort();
    const extra = [...keys].filter((key) => !baseKeys.has(key)).sort();

    expect({ file, missing, extra }).toEqual({ file, missing: [], extra: [] });
  });
});
