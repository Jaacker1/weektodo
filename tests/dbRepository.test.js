import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import dbRepository from "../src/repositories/dbRepository";

const STORES = ["todo_lists", "repeating_events", "repeating_events_by_date"];

describe("dbRepository", () => {
  beforeEach(async () => {
    for (const store of STORES) {
      await dbRepository.clear(store);
    }
  });

  it("creates all application stores when opening the database", async () => {
    const db = await dbRepository.open();

    for (const store of STORES) {
      expect(db.objectStoreNames.contains(store)).toBe(true);
    }
  });

  it("adds and reads objects by id", async () => {
    await dbRepository.add("todo_lists", "20260101", [{ text: "task" }]);

    await expect(dbRepository.get("todo_lists", "20260101")).resolves.toEqual([{ text: "task" }]);
    await expect(dbRepository.get("todo_lists", "missing")).resolves.toBeUndefined();
  });

  it("rejects adding a duplicate id", async () => {
    await dbRepository.add("todo_lists", "20260101", []);

    await expect(dbRepository.add("todo_lists", "20260101", [])).rejects.toBeTruthy();
  });

  it("updates an existing record and snapshots the value", async () => {
    const original = [{ text: "first", checked: false }];
    await dbRepository.add("todo_lists", "20260101", original);

    const updated = [{ text: "updated", checked: true }];
    const pending = dbRepository.update("todo_lists", "20260101", updated);
    updated.push({ text: "mutated after call", checked: false });
    await pending;

    await expect(dbRepository.get("todo_lists", "20260101")).resolves.toEqual([{ text: "updated", checked: true }]);
  });

  it("deletes a single record", async () => {
    await dbRepository.add("todo_lists", "20260101", []);
    await dbRepository.add("todo_lists", "20260102", []);

    await dbRepository.delete("todo_lists", "20260101");

    await expect(dbRepository.get("todo_lists", "20260101")).resolves.toBeUndefined();
    await expect(dbRepository.get("todo_lists", "20260102")).resolves.toEqual([]);
  });

  it("selects all records keyed by id", async () => {
    await dbRepository.add("repeating_events", "a", { data: { text: "A" } });
    await dbRepository.add("repeating_events", "b", { data: { text: "B" } });

    await expect(dbRepository.selectAll("repeating_events")).resolves.toEqual({
      a: { data: { text: "A" } },
      b: { data: { text: "B" } },
    });
  });

  it("clears only the requested store", async () => {
    await dbRepository.add("todo_lists", "20260101", [{ text: "task" }]);
    await dbRepository.add("repeating_events", "event", { data: {} });

    await dbRepository.clear("todo_lists");

    await expect(dbRepository.selectAll("todo_lists")).resolves.toEqual({});
    await expect(dbRepository.get("repeating_events", "event")).resolves.toEqual({ data: {} });
  });

  it("rejects operations on unknown stores and keeps working afterwards", async () => {
    await expect(dbRepository.get("unknown", "id")).rejects.toBeTruthy();
    await expect(dbRepository.get("todo_lists", "20260101")).resolves.toBeUndefined();
  });
});
