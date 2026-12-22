import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/repositories/toDoListRepository", () => ({
  default: { update: vi.fn(), remove: vi.fn() },
}));
vi.mock("../src/repositories/repeatingEventByDateRepository", () => ({
  default: { update: vi.fn(), remove: vi.fn() },
}));

import toDoListRepository from "../src/repositories/toDoListRepository";
import repeatingEventByDateRepository from "../src/repositories/repeatingEventByDateRepository";
import repeatingEvents from "../src/helpers/repeatingEvents";

function createStore(overrides) {
  const list = overrides.list;
  return {
    getters: {
      config: { autoReorderTasks: false, ...(overrides.config || {}) },
      todoLists: overrides.todoLists || { "20260101": list },
      repeatingEventList: overrides.repeatingEventList || {},
      repeatingEventDateCache: overrides.repeatingEventDateCache || {},
      repeatingEventByDate: overrides.repeatingEventByDate || { "20260101": {} },
    },
    commit: vi.fn((type, payload) => {
      if (type === "removeTodo") list.splice(payload.index, 1);
      if (type === "addTodo") list.push(payload);
    }),
  };
}

describe("repeatingEvents.removeGeneratedRepeatingEvents", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("removes all obsolete repeating instances without skipping items", () => {
    const list = [
      { text: "gone-1", repeatingEvent: "gone-1", listId: "29991231" },
      { text: "keep-1", repeatingEvent: null, listId: "29991231" },
      { text: "gone-2", repeatingEvent: "gone-2", listId: "29991231" },
      { text: "existing", repeatingEvent: "existing", listId: "29991231" },
    ];

    const store = createStore({
      list,
      repeatingEventList: { existing: { data: {} } },
    });

    repeatingEvents.removeGeneratedRepeatingEvents("20260101", { $store: store });

    expect(list.map((t) => t.text)).toEqual(["keep-1", "existing"]);
    expect(store.commit).toHaveBeenCalledWith("removeTodo", { toDoListId: "29991231", index: 2 });
    expect(store.commit).toHaveBeenCalledWith("removeTodo", { toDoListId: "29991231", index: 0 });
    expect(store.commit).toHaveBeenCalledTimes(2);
    expect(toDoListRepository.update).toHaveBeenCalledTimes(2);
  });

  it("clears repeatingEvent flag instead of removing for past tasks", () => {
    const list = [{ text: "past", repeatingEvent: "gone", listId: "20200101" }];
    const store = createStore({ list });

    repeatingEvents.removeGeneratedRepeatingEvents("20260101", { $store: store });

    expect(list).toHaveLength(1);
    expect(list[0].repeatingEvent).toBeNull();
    expect(store.commit).not.toHaveBeenCalled();
    expect(toDoListRepository.update).toHaveBeenCalledTimes(1);
  });

  it("does not touch current repeating instances", () => {
    const list = [{ text: "current", repeatingEvent: "event-1", listId: "29991231" }];
    const store = createStore({
      list,
      repeatingEventList: { "event-1": { data: {} } },
    });

    repeatingEvents.removeGeneratedRepeatingEvents("20260101", { $store: store });

    expect(list).toEqual([{ text: "current", repeatingEvent: "event-1", listId: "29991231" }]);
    expect(toDoListRepository.update).not.toHaveBeenCalled();
  });
});

describe("repeatingEvents.generateRepeatingEventsInstances", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates the instance once and caches it by date", () => {
    const list = [];
    const byDate = { "20260101": {} };
    const store = createStore({
      list,
      repeatingEventList: {
        "event-1": { data: { text: "recurring", repeatingEvent: "event-1", checked: false } },
      },
      repeatingEventDateCache: { "20260101": ["event-1"] },
      repeatingEventByDate: byDate,
    });
    const vue = { $store: store };

    repeatingEvents.generateRepeatingEventsInstances("20260101", vue);

    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ text: "recurring", listId: "20260101" });
    expect(byDate["20260101"]["event-1"]).toBe(true);
    expect(toDoListRepository.update).toHaveBeenCalledTimes(1);
    expect(repeatingEventByDateRepository.update).toHaveBeenCalledWith("20260101", { "event-1": true });

    // Second run on the same date must not duplicate the instance.
    repeatingEvents.generateRepeatingEventsInstances("20260101", vue);
    expect(list).toHaveLength(1);
    expect(store.commit).toHaveBeenCalledTimes(1);
    expect(toDoListRepository.update).toHaveBeenCalledTimes(1);
  });
});
