import { describe, expect, it } from "vitest";
import dayjs, { parseConfigDate, parseDateId, toDayjs, toDayjsLocale } from "../src/helpers/dayjs";

describe("dayjs helpers", () => {
  it("parses YYYYMMDD list ids as calendar dates", () => {
    const date = parseDateId("20261221");
    expect(date.isValid()).toBe(true);
    expect(date.format("YYYYMMDD")).toBe("20261221");
    expect(date.add(1, "day").format("YYYYMMDD")).toBe("20261222");
  });

  it("parses stored config dates in both supported formats", () => {
    expect(parseConfigDate("20261221").format("YYYY-MM-DD")).toBe("2026-12-21");
    expect(parseConfigDate("2026-12-21").format("YYYY-MM-DD")).toBe("2026-12-21");
    expect(parseConfigDate("not-a-date").isValid()).toBe(false);
  });

  it("normalizes legacy stored moment-like objects", () => {
    const legacyValue = { _d: new Date("2026-12-21T00:00:00.000Z") };
    expect(toDayjs(legacyValue).isValid()).toBe(true);
  });

  it("compares calendar days correctly", () => {
    expect(parseDateId("20261220").isBefore(dayjs("2026-12-21"), "day")).toBe(true);
    expect(parseDateId("20261221").isBefore(dayjs("2026-12-21"), "day")).toBe(false);
  });

  it("maps application language codes to dayjs locales", () => {
    expect(toDayjsLocale("zh_cn")).toBe("zh-cn");
    expect(toDayjsLocale("zh_tw")).toBe("zh-tw");
    expect(toDayjsLocale("unknown")).toBe("en");
  });

  it("formats localized dates used by the calendar headers", () => {
    const date = parseDateId("20261221");
    expect(date.locale(toDayjsLocale("es")).format("dddd")).toBe("lunes");
    expect(date.locale(toDayjsLocale("es")).format("LL")).toBe("21 de diciembre de 2026");
  });
});
