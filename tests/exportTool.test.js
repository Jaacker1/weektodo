import { describe, expect, it } from "vitest";
import { isValidBackup, sanitizeFilename } from "../src/helpers/exportTool";

function validBackup() {
  return {
    config: JSON.stringify({ language: "en" }),
    customTodoListIds: "[]",
    todoLists: {},
    repeating_events: {},
    repeating_events_by_date: {},
  };
}

describe("isValidBackup", () => {
  it("accepts a valid backup", () => {
    expect(isValidBackup(validBackup())).toBe(true);
  });

  it("accepts a backup without the optional repeating event tables", () => {
    const backup = validBackup();
    delete backup.repeating_events;
    delete backup.repeating_events_by_date;
    expect(isValidBackup(backup)).toBe(true);
  });

  it("rejects non-object or null values", () => {
    expect(isValidBackup(null)).toBe(false);
    expect(isValidBackup(undefined)).toBe(false);
    expect(isValidBackup([])).toBe(false);
    expect(isValidBackup("backup")).toBe(false);
  });

  it("rejects missing or invalid config", () => {
    expect(isValidBackup({ todoLists: {} })).toBe(false);
    expect(isValidBackup({ config: {}, todoLists: {} })).toBe(false);
    expect(isValidBackup({ config: "{not json", todoLists: {} })).toBe(false);
    expect(isValidBackup({ config: "null", todoLists: {} })).toBe(false);
    expect(isValidBackup({ config: "[]", todoLists: {} })).toBe(false);
  });

  it("accepts a backup without customTodoListIds", () => {
    const backup = validBackup();
    delete backup.customTodoListIds;
    expect(isValidBackup(backup)).toBe(true);
  });

  it("rejects invalid customTodoListIds", () => {
    expect(isValidBackup({ ...validBackup(), customTodoListIds: [] })).toBe(false);
    expect(isValidBackup({ ...validBackup(), customTodoListIds: "{}" })).toBe(false);
    expect(isValidBackup({ ...validBackup(), customTodoListIds: "{bad" })).toBe(false);
  });

  it("rejects missing or invalid todoLists", () => {
    const backup = validBackup();
    delete backup.todoLists;
    expect(isValidBackup(backup)).toBe(false);
    expect(isValidBackup({ config: validBackup().config, todoLists: [] })).toBe(false);
  });

  it("rejects invalid optional repeating event tables", () => {
    const backup = validBackup();
    backup.repeating_events = [];
    expect(isValidBackup(backup)).toBe(false);

    const backup2 = validBackup();
    backup2.repeating_events_by_date = "bad";
    expect(isValidBackup(backup2)).toBe(false);
  });

  it("rejects malformed todo list entries", () => {
    expect(isValidBackup({ ...validBackup(), todoLists: { "20260101": "not-a-list" } })).toBe(false);
    expect(isValidBackup({ ...validBackup(), todoLists: { "20260101": ["not-an-object"] } })).toBe(false);
    expect(isValidBackup({ ...validBackup(), todoLists: { "20260101": [{ text: "ok", checked: false }] } })).toBe(true);
  });

  it("rejects malformed repeating event entries", () => {
    expect(isValidBackup({ ...validBackup(), repeating_events: { e1: "bad" } })).toBe(false);
    expect(isValidBackup({ ...validBackup(), repeating_events: { e1: { id: "e1" } } })).toBe(false);
    expect(isValidBackup({ ...validBackup(), repeating_events: { e1: { id: "e1", data: { text: "ok" } } } })).toBe(true);
    expect(isValidBackup({ ...validBackup(), repeating_events_by_date: { "20260101": [] } })).toBe(false);
    expect(isValidBackup({ ...validBackup(), repeating_events_by_date: { "20260101": { e1: true } } })).toBe(true);
  });

  it("rejects malformed custom list ids", () => {
    expect(isValidBackup({ ...validBackup(), customTodoListIds: '["not-an-object"]' })).toBe(false);
    expect(isValidBackup({ ...validBackup(), customTodoListIds: '[{"listId":"1","listName":"A"}]' })).toBe(true);
  });
});

describe("sanitizeFilename", () => {
  it("keeps plain names unchanged", () => {
    expect(sanitizeFilename("Personal")).toBe("Personal");
    expect(sanitizeFilename("Mi Trabajo")).toBe("Mi Trabajo");
  });

  it("strips characters that are invalid in filenames", () => {
    expect(sanitizeFilename('a/b\\c:d*e?f"g<h>i|j')).toBe("abcdefghij");
  });

  it("trims whitespace and collapses runs of spaces", () => {
    expect(sanitizeFilename("  spaced   out  ")).toBe("spaced out");
  });

  it("limits the length to 60 characters", () => {
    expect(sanitizeFilename("a".repeat(100)).length).toBe(60);
  });
});
