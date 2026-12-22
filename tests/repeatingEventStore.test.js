import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/repositories/dbRepository", () => ({
  default: {
    get: vi.fn(),
    selectAll: vi.fn(),
  },
}));

import dbRepository from "../src/repositories/dbRepository";
import repeatingEventModule from "../src/store/modules/repeatingEvent.store";
import repeatingEventDateCacheModule from "../src/store/modules/repeatingEventDateCache.store";

function mutate(module, type, state, payload) {
  return module.mutations[type](state, payload);
}

describe("repeatingEvent store mutations", () => {
  it("loads, updates and removes repeating events", () => {
    const state = { repeatingEventList: {}, repeatingEventByDate: {} };

    mutate(repeatingEventModule, "loadRepeatingEvent", state, { id: "a", data: { text: "A" } });
    expect(state.repeatingEventList.a).toEqual({ id: "a", data: { text: "A" } });

    mutate(repeatingEventModule, "updateRepeatingEvent", state, { key: "a", val: { id: "a", data: { text: "B" } } });
    expect(state.repeatingEventList.a.data.text).toBe("B");

    mutate(repeatingEventModule, "loadRepeatingEventList", state, { b: { id: "b" } });
    expect(Object.keys(state.repeatingEventList)).toEqual(["b"]);

    mutate(repeatingEventModule, "removeRepeatingEvent", state, "b");
    expect(state.repeatingEventList).toEqual({});
  });

  it("stores generated repeating events by date and normalizes falsy values", () => {
    const state = { repeatingEventList: {}, repeatingEventByDate: {} };

    mutate(repeatingEventModule, "loadRepeatingEventGeneratedByDate", state, { key: "20260101", val: { a: true } });
    expect(state.repeatingEventByDate["20260101"]).toEqual({ a: true });

    mutate(repeatingEventModule, "loadRepeatingEventGeneratedByDate", state, { key: "20260102", val: null });
    expect(state.repeatingEventByDate["20260102"]).toEqual({});
  });
});

describe("repeatingEvent store actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads a single repeating event", async () => {
    const commit = vi.fn();
    dbRepository.get.mockResolvedValue({ id: "a", data: { text: "A" } });

    await repeatingEventModule.actions.loadRepeatingEvent({ commit }, "a");

    expect(commit).toHaveBeenCalledWith("loadRepeatingEvent", { id: "a", data: { text: "A" } });
  });

  it("does not commit when a single repeating event is missing", async () => {
    const commit = vi.fn();
    dbRepository.get.mockResolvedValue(undefined);

    await repeatingEventModule.actions.loadRepeatingEvent({ commit }, "missing");

    expect(commit).not.toHaveBeenCalled();
  });

  it("loads all repeating events and recovers from errors", async () => {
    const commit = vi.fn();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    dbRepository.selectAll.mockResolvedValueOnce({ a: { id: "a" } });

    await repeatingEventModule.actions.loadAllRepeatingEvent({ commit });
    expect(commit).toHaveBeenLastCalledWith("loadRepeatingEventList", { a: { id: "a" } });

    dbRepository.selectAll.mockRejectedValueOnce(new Error("boom"));
    await repeatingEventModule.actions.loadAllRepeatingEvent({ commit });
    expect(commit).toHaveBeenLastCalledWith("loadRepeatingEventList", {});
    errorSpy.mockRestore();
  });

  it("loads generated events by date and normalizes missing data on error", async () => {
    const commit = vi.fn();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    dbRepository.get.mockResolvedValueOnce({ a: true });

    await repeatingEventModule.actions.loadRepeatingEventGeneratedByDate({ commit }, "20260101");
    expect(commit).toHaveBeenLastCalledWith("loadRepeatingEventGeneratedByDate", { key: "20260101", val: { a: true } });

    dbRepository.get.mockRejectedValueOnce(new Error("boom"));
    await repeatingEventModule.actions.loadRepeatingEventGeneratedByDate({ commit }, "20260102");
    expect(commit).toHaveBeenLastCalledWith("loadRepeatingEventGeneratedByDate", { key: "20260102", val: null });
    errorSpy.mockRestore();
  });
});

describe("repeatingEventDateCache store mutations", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const rule = {
    id: "event-1",
    repeating_rule:
      "DTSTART:20260101T100000Z\nRRULE:FREQ=DAILY;COUNT=3",
  };

  it("loads repeating event ids into the date cache", () => {
    const state = { repeatingEventDateCache: {} };

    mutate(repeatingEventDateCacheModule, "loadRepeatingEventDateCache", state, { "event-1": rule });

    expect(state.repeatingEventDateCache).toEqual({
      "20260101": ["event-1"],
      "20260102": ["event-1"],
      "20260103": ["event-1"],
    });
  });

  it("appends to existing date entries and adds a single event", () => {
    const state = { repeatingEventDateCache: { "20260101": ["existing"] } };

    mutate(repeatingEventDateCacheModule, "addRepeatingEventToDateCache", state, rule);

    expect(state.repeatingEventDateCache["20260101"]).toEqual(["existing", "event-1"]);
    expect(state.repeatingEventDateCache["20260102"]).toEqual(["event-1"]);
    expect(state.repeatingEventDateCache["20260103"]).toEqual(["event-1"]);
  });

  it("resets the cache", () => {
    const state = { repeatingEventDateCache: { "20260101": ["event-1"] } };

    mutate(repeatingEventDateCacheModule, "resetRepeatingEventDateCache", state);

    expect(state.repeatingEventDateCache).toEqual({});
  });
});
