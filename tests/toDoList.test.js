import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, shallowMount } from "@vue/test-utils";
import { reactive } from "vue";

vi.mock("../src/repositories/toDoListRepository", () => ({
  default: { update: vi.fn(), remove: vi.fn() },
}));
vi.mock("../src/helpers/notifications", () => ({
  default: { refreshDayNotifications: vi.fn(), createNotificationAlert: vi.fn() },
}));
vi.mock("../src/helpers/repeatingEvents.js", () => ({
  default: {
    generateRepeatingEventsInstances: vi.fn(),
    removeGeneratedRepeatingEvents: vi.fn(),
  },
}));

import toDoListRepository from "../src/repositories/toDoListRepository";
import notifications from "../src/helpers/notifications";
import repeatingEvents from "../src/helpers/repeatingEvents";
import todolistModule from "../src/store/modules/todolist.store";
import toDoList from "../src/components/toDoList.vue";

function createStore({ initialLists = {}, config = {} } = {}) {
  const state = reactive({
    todoLists: Object.fromEntries(
      Object.entries(initialLists).map(([id, tasks]) => [id, tasks.map((task) => ({ ...task }))])
    ),
    cTodoListIds: [],
    selectedDates: [],
  });
  const store = {
    getters: {
      todoLists: state.todoLists,
      cTodoListIds: state.cTodoListIds,
      selectedDates: state.selectedDates,
      config: {
        columns: 5,
        customColumns: 5,
        autoReorderTasks: false,
        ...config,
      },
    },
    commit: vi.fn((type, payload) => {
      const mutation = todolistModule.mutations[type];
      if (mutation) return mutation.call(store, state, payload);
    }),
    dispatch: vi.fn(async (type, arg) => {
      if (type === "loadTodoLists") {
        store.commit("loadTodoLists", {
          todoListId: arg,
          todoList: (initialLists[arg] || []).map((task) => ({ ...task })),
        });
      }
    }),
  };
  return { store, state };
}

function makeTask(text, listId = "20260101", extra = {}) {
  return {
    text,
    checked: false,
    listId,
    desc: "",
    subTaskList: [],
    color: "none",
    priority: 0,
    tags: [],
    time: null,
    alarm: false,
    repeatingEvent: null,
    ...extra,
  };
}

function makeDropEvent(item, index) {
  return {
    dataTransfer: {
      getData: (key) => {
        if (key === "item") return typeof item === "string" ? item : JSON.stringify(item);
        if (key === "index") return String(index);
        return "";
      },
    },
  };
}

let wrapper;

async function mountList({ id = "20260101", initialLists, config, props = {} } = {}) {
  const { store, state } = createStore({ initialLists, config });
  wrapper = shallowMount(toDoList, {
    props: { id, ...props },
    global: {
      mocks: {
        $store: store,
        $t: (key) => key,
      },
      stubs: {
        "list-header": true,
        "to-do-item": true,
      },
    },
  });
  await flushPromises();
  return { wrapper, store, state };
}

describe("toDoList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
  });

  it("loads tasks from the store and emits todoListMounted", async () => {
    const { wrapper: list } = await mountList({
      initialLists: { "20260101": [makeTask("one"), makeTask("two")] },
    });

    expect(list.findAll(".to-do-list li")).toHaveLength(2);
    expect(list.emitted("todoListMounted")[0]).toEqual(["20260101"]);
    expect(repeatingEvents.generateRepeatingEventsInstances).toHaveBeenCalledWith("20260101", list.vm);
    expect(repeatingEvents.removeGeneratedRepeatingEvents).toHaveBeenCalledWith("20260101", list.vm);
  });

  it("marks past dates as old and skips repeating cleanup for custom lists", async () => {
    const { wrapper: oldList } = await mountList({ id: "20200101" });
    expect(oldList.classes()).toContain("old-date");
    oldList.unmount();
    vi.clearAllMocks();

    const { wrapper: customList } = await mountList({
      id: "work",
      props: { customTodoList: true, cTodoListIndex: 0 },
    });
    expect(customList.classes()).not.toContain("old-date");
    expect(repeatingEvents.removeGeneratedRepeatingEvents).not.toHaveBeenCalled();
    expect(customList.vm.columns).toBe(5);
  });

  it("adds a new task on enter and persists the list", async () => {
    const { wrapper: list, state } = await mountList();
    const input = list.find(".new-todo-input");

    await input.setValue("Write tests");
    await input.trigger("keyup.enter");

    expect(state.todoLists["20260101"]).toHaveLength(1);
    expect(state.todoLists["20260101"][0]).toMatchObject({
      text: "Write tests",
      checked: false,
      listId: "20260101",
      alarm: false,
      repeatingEvent: null,
    });
    expect(toDoListRepository.update).toHaveBeenCalledWith("20260101", state.todoLists["20260101"]);
    expect(notifications.refreshDayNotifications).toHaveBeenCalledWith(list.vm, "20260101");
    expect(input.element.value).toBe("");
  });

  it("adds a new task on blur and ignores empty input", async () => {
    const { wrapper: list, state } = await mountList();
    const input = list.find(".new-todo-input");

    await input.trigger("blur");
    expect(state.todoLists["20260101"]).toHaveLength(0);

    await input.setValue("Blurred task");
    await input.trigger("blur");
    expect(state.todoLists["20260101"].map((t) => t.text)).toEqual(["Blurred task"]);
  });

  it("clears the input on escape", async () => {
    const { wrapper: list } = await mountList();
    const input = list.find(".new-todo-input");

    await input.setValue("Never mind");
    await input.trigger("keyup.esc");

    expect(input.element.value).toBe("");
  });

  it("reorders tasks within the same list on drop", async () => {
    const tasks = [makeTask("a"), makeTask("b"), makeTask("c")];
    const { wrapper: list, state } = await mountList({ initialLists: { "20260101": tasks } });

    list.vm.onDrop(makeDropEvent(tasks[0], 0), "20260101", 1);

    expect(state.todoLists["20260101"].map((t) => t.text)).toEqual(["b", "a", "c"]);
    expect(toDoListRepository.update).toHaveBeenCalledWith("20260101", state.todoLists["20260101"]);
  });

  it("moves a task to another list and clears its repeating event", async () => {
    const moved = makeTask("move me", "20260101", { repeatingEvent: "event-1" });
    const { wrapper: list, state } = await mountList({
      initialLists: {
        "20260101": [moved],
        "20260102": [makeTask("stay", "20260102")],
      },
    });

    list.vm.onDrop(makeDropEvent(state.todoLists["20260101"][0], 0), "20260102", 0);

    expect(state.todoLists["20260101"]).toEqual([]);
    expect(state.todoLists["20260102"].map((t) => t.text)).toEqual(["move me", "stay"]);
    expect(state.todoLists["20260102"][0]).toMatchObject({
      listId: "20260102",
      repeatingEvent: null,
    });
    expect(toDoListRepository.update).toHaveBeenCalledWith("20260101", []);
    expect(toDoListRepository.update).toHaveBeenCalledWith("20260102", state.todoLists["20260102"]);
  });

  it("appends tasks dropped on the empty area", async () => {
    const moved = makeTask("drop end", "20260101");
    const { wrapper: list, state } = await mountList({
      initialLists: { "20260101": [moved, makeTask("first", "20260101")] },
    });
    list.vm.fakeItemsDragHover = true;

    list.vm.onDropAtEnd(makeDropEvent(moved, 0), "20260101");

    expect(state.todoLists["20260101"].map((t) => t.text)).toEqual(["first", "drop end"]);
    expect(list.vm.fakeItemsDragHover).toBe(false);
  });

  it("ignores malformed or out-of-range drag data", async () => {
    const tasks = [makeTask("a")];
    const { wrapper: list, state } = await mountList({ initialLists: { "20260101": tasks } });

    list.vm.onDrop(makeDropEvent("{not json", 0), "20260101", 0);
    list.vm.onDrop(makeDropEvent(tasks[0], 5), "20260101", 0);
    list.vm.onDrop(makeDropEvent(makeTask("ghost", "missing"), 0), "20260101", 0);

    expect(state.todoLists["20260101"].map((t) => t.text)).toEqual(["a"]);
    expect(toDoListRepository.update).not.toHaveBeenCalled();
  });
});
