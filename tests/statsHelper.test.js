import { describe, expect, it } from "vitest";
import statsHelper from "../src/helpers/statsHelper";

function task(text, checked) {
  return { text, checked, listId: "x", desc: "", subTaskList: [], color: "none", priority: 0, tags: [], time: null };
}

function dayId(offset) {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

describe("statsHelper.compute", () => {
  it("returns zeros and 0% rate when there is no data", () => {
    const result = statsHelper.compute({}, 14, "en");
    expect(result.days).toHaveLength(14);
    expect(result.totals).toEqual({ completed: 0, pending: 0, total: 0, rate: 0 });
  });

  it("counts completed and pending tasks per day", () => {
    const today = dayId(0);
    const lists = { [today]: [task("a", true), task("b", false), task("c", true)] };
    const result = statsHelper.compute(lists, 7, "en");
    const todayStats = result.days.find((d) => d.id === today);
    expect(todayStats.completed).toBe(2);
    expect(todayStats.pending).toBe(1);
    expect(todayStats.total).toBe(3);
    expect(result.totals).toEqual({ completed: 2, pending: 1, total: 3, rate: 67 });
  });

  it("only includes the requested window of days", () => {
    const lists = { [dayId(30)]: [task("old", true)] };
    const result = statsHelper.compute(lists, 14, "en");
    expect(result.totals.total).toBe(0);
  });

  it("ignores malformed task entries", () => {
    const lists = { [dayId(0)]: [null, { text: 42 }, task("ok", false)] };
    const result = statsHelper.compute(lists, 7, "en");
    expect(result.totals.total).toBe(1);
    expect(result.totals.pending).toBe(1);
  });

  it("excludes unknown list ids (custom lists) from daily stats", () => {
    const lists = { "20260101T0000000001": [task("custom", true)] };
    const result = statsHelper.compute(lists, 7, "en");
    expect(result.totals.total).toBe(0);
  });
});

describe("statsHelper.streak", () => {
  it("is zero with no completed tasks", () => {
    expect(statsHelper.streak({ [dayId(0)]: [task("a", false)] })).toBe(0);
  });

  it("counts consecutive days ending today", () => {
    const lists = {
      [dayId(0)]: [task("a", true)],
      [dayId(1)]: [task("b", true)],
      [dayId(2)]: [task("c", true)],
      [dayId(3)]: [task("d", false)],
    };
    expect(statsHelper.streak(lists)).toBe(3);
  });

  it("stops at the first day without completions", () => {
    const lists = {
      [dayId(0)]: [task("a", true)],
      [dayId(1)]: [],
      [dayId(2)]: [task("c", true)],
    };
    expect(statsHelper.streak(lists)).toBe(1);
  });
});