import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/repositories/dbRepository", () => ({
  default: {
    get: vi.fn(),
    add: vi.fn(),
  },
}));

import dbRepository from "../src/repositories/dbRepository";
import todolistModule from "../src/store/modules/todolist.store";

function createState(overrides = {}) {
  return {
    todoLists: {},
    cTodoListIds: [],
    selectedDates: [],
    ...overrides,
  };
}

function mutate(type, state, payload, context = {}) {
  return todolistModule.mutations[type].call(context, state, payload);
}

describe("todolist store mutations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads and clears a todo list", () => {
    const state = createState();

    mutate("loadTodoLists", state, { todoListId: "20260101", todoList: [{ text: "a" }] });
    expect(state.todoLists["20260101"]).toEqual([{ text: "a" }]);

    mutate("clearTodoList", state, "20260101");
    expect(state.todoLists["20260101"]).toEqual([]);
  });

  it("toggles a todo checked state", () => {
    const state = createState({ todoLists: { "20260101": [{ text: "a", checked: false }] } });

    mutate("checkTodo", state, { toDoListId: "20260101", index: 0 });
    expect(state.todoLists["20260101"][0].checked).toBe(true);

    mutate("checkTodo", state, { toDoListId: "20260101", index: 0 });
    expect(state.todoLists["20260101"][0].checked).toBe(false);
  });

  it("moves a todo to the end", () => {
    const state = createState({
      todoLists: { "20260101": [{ text: "a" }, { text: "b" }, { text: "c" }] },
    });

    mutate("moveTodoToEnd", state, { toDoListId: "20260101", index: 0 });

    expect(state.todoLists["20260101"].map((t) => t.text)).toEqual(["b", "c", "a"]);
  });

  it("adds, updates, inserts and removes todos", () => {
    const state = createState({ todoLists: { "20260101": [] } });
    const todo = { text: "a", listId: "20260101", repeatingEvent: "event-1" };

    mutate("addTodo", state, todo);
    expect(state.todoLists["20260101"]).toHaveLength(1);

    mutate("updateTodo", state, { toDoListId: "20260101", index: 0, text: "renamed" });
    expect(state.todoLists["20260101"][0]).toMatchObject({ text: "renamed", repeatingEvent: null });

    mutate("insertTodo", state, { toDoListId: "20260101", index: 0, toDo: { text: "inserted", listId: "20260101" } });
    expect(state.todoLists["20260101"].map((t) => t.text)).toEqual(["inserted", "renamed"]);

    mutate("removeTodo", state, { toDoListId: "20260101", index: 0 });
    expect(state.todoLists["20260101"].map((t) => t.text)).toEqual(["renamed"]);
  });

  it("checks all items in a list", () => {
    const state = createState({
      todoLists: { "20260101": [{ checked: false }, { checked: false }] },
    });

    mutate("checkAllItems", state, "20260101");

    expect(state.todoLists["20260101"].every((todo) => todo.checked)).toBe(true);
  });

  it("moves only undone items to the front of the destination list", () => {
    const state = createState({
      todoLists: {
        "20260101": [
          { text: "undone-1", checked: false, listId: "20260101", repeatingEvent: "event-1" },
          { text: "done", checked: true, listId: "20260101", repeatingEvent: null },
          { text: "undone-2", checked: false, listId: "20260101", repeatingEvent: null },
        ],
        "20260102": [{ text: "existing", checked: false, listId: "20260102", repeatingEvent: null }],
      },
    });

    mutate("moveUndoneItems", state, { origenId: "20260101", destinyId: "20260102" });

    expect(state.todoLists["20260101"].map((t) => t.text)).toEqual(["done"]);
    expect(state.todoLists["20260102"].map((t) => t.text)).toEqual(["undone-1", "undone-2", "existing"]);
    expect(state.todoLists["20260102"].slice(0, 2)).toEqual([
      { text: "undone-1", checked: false, listId: "20260102", repeatingEvent: null },
      { text: "undone-2", checked: false, listId: "20260102", repeatingEvent: null },
    ]);
  });

  it("manages custom list ids", () => {
    const state = createState();
    const context = {
      commit: vi.fn((type, payload) => todolistModule.mutations[type].call(context, state, payload)),
    };
    const { commit } = context;

    mutate("loadCustomTodoListsIds", state, [{ listId: "work", listName: "Work" }]);
    expect(state.cTodoListIds).toEqual([{ listId: "work", listName: "Work" }]);

    mutate("newCustomTodoList", state, { listId: "home", listName: "Home" }, context);
    expect(state.cTodoListIds).toHaveLength(2);
    expect(state.todoLists.home).toEqual([]);
    expect(commit).toHaveBeenCalledWith("loadTodoLists", { todoListId: "home", todoList: [] });

    mutate("updateCustomTodoList", state, { index: 0, name: "Job" });
    expect(state.cTodoListIds[0].listName).toBe("Job");

    mutate("removeCustomTodoList", state, { id: "home", index: 1 });
    expect(state.cTodoListIds).toEqual([{ listId: "work", listName: "Job" }]);
    expect(state.todoLists).not.toHaveProperty("home");
  });

  it("updates selected dates", () => {
    const state = createState();

    mutate("updateSelectedDates", state, ["20260101", "20260102"]);

    expect(state.selectedDates).toEqual(["20260101", "20260102"]);
  });
});

describe("todolist store actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads an existing list from the database", async () => {
    const commit = vi.fn();
    dbRepository.get.mockResolvedValue([{ text: "stored" }]);

    await todolistModule.actions.loadTodoLists({ commit }, "20260101");

    expect(dbRepository.get).toHaveBeenCalledWith("todo_lists", "20260101");
    expect(commit).toHaveBeenCalledWith("loadTodoLists", {
      todoListId: "20260101",
      todoList: [{ text: "stored" }],
    });
    expect(dbRepository.add).not.toHaveBeenCalled();
  });

  it("creates an empty list when the database has none", async () => {
    const commit = vi.fn();
    dbRepository.get.mockResolvedValue(undefined);

    await todolistModule.actions.loadTodoLists({ commit }, "20260101");

    expect(commit).toHaveBeenNthCalledWith(1, "loadTodoLists", { todoListId: "20260101", todoList: [] });
    expect(dbRepository.add).toHaveBeenCalledWith("todo_lists", "20260101", []);
  });

  it("falls back to an empty list when loading fails", async () => {
    const commit = vi.fn();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    dbRepository.get.mockRejectedValue(new Error("boom"));

    await todolistModule.actions.loadTodoLists({ commit }, "20260101");

    expect(commit).toHaveBeenCalledWith("loadTodoLists", { todoListId: "20260101", todoList: [] });
    errorSpy.mockRestore();
  });
});
