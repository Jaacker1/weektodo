import { describe, expect, it } from "vitest";
import searchHelper from "../src/helpers/searchHelper";

function task(text, extra = {}) {
  return { text, checked: false, listId: "20260101", desc: "", subTaskList: [], color: "none", priority: 0, tags: [], time: null, ...extra };
}

const customLists = [
  { listId: "20260101T0000000001", listName: "Work" },
  { listId: "20260101T0000000002", listName: "Home" },
];

describe("searchHelper.search", () => {
  it("returns no results for an empty or blank query", () => {
    expect(searchHelper.search({}, customLists, "")).toEqual([]);
    expect(searchHelper.search({}, customLists, "   ")).toEqual([]);
  });

  it("finds tasks by title across day and custom lists", () => {
    const lists = {
      "20260101": [task("Buy milk"), task("Read book")],
      "20260101T0000000001": [task("Work meeting")],
    };
    const results = searchHelper.search(lists, customLists, "buy");
    expect(results).toHaveLength(1);
    expect(results[0].task.text).toBe("Buy milk");
    expect(results[0].listType).toBe("day");
    expect(results[0].label).toContain("2026");
  });

  it("matches case-insensitively and ignoring accents", () => {
    const lists = { "20260101": [task("Café con leche")] };
    const results = searchHelper.search(lists, customLists, "cafe");
    expect(results).toHaveLength(1);
  });

  it("ranks prefix matches before substring matches", () => {
    const lists = { "20260101": [task("Shopping for milk"), task("Milk run")] };
    const results = searchHelper.search(lists, customLists, "milk");
    expect(results[0].task.text).toBe("Milk run");
    expect(results[0].matchedIn).toBe(0);
    expect(results[1].matchedIn).toBe(1);
  });

  it("matches descriptions and subtasks with a lower rank", () => {
    const lists = {
      "20260101": [task("Task A", { desc: "mentions chiropractor" }), task("Task B", { subTaskList: [{ text: "call chiropractor", checked: false }] })],
    };
    const results = searchHelper.search(lists, customLists, "chiropractor");
    expect(results).toHaveLength(2);
    expect(results[0].matchedIn).toBe(2);
    expect(results[1].matchedIn).toBe(3);
  });

  it("labels custom lists with their names and sorts them after days", () => {
    const lists = {
      "20260101T0000000002": [task("Feed the plants, water them")],
      "20260101": [task("Buy water")],
    };
    const results = searchHelper.search(lists, customLists, "water");
    expect(results[0].listType).toBe("day");
    expect(results[1].listType).toBe("custom");
    expect(results[1].label).toBe("Home");
  });

  it("falls back to the raw id for unknown custom lists", () => {
    const lists = { "999": [task("Orphan task")] };
    const results = searchHelper.search(lists, customLists, "orphan");
    expect(results[0].label).toBe("999");
  });

  it("ignores malformed entries and non-matching tasks", () => {
    const lists = { "20260101": [null, task("Unrelated"), { text: 42 }] };
    expect(searchHelper.search(lists, customLists, "buy")).toEqual([]);
  });
});