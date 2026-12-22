import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { shallowMount } from "@vue/test-utils";

vi.mock("bootstrap", () => ({
  Toast: { getOrCreateInstance: vi.fn(() => ({ show: vi.fn(), hide: vi.fn() })) },
  Modal: { getOrCreateInstance: vi.fn(() => ({ show: vi.fn(), hide: vi.fn() })) },
}));
vi.mock("@manuelernestog/click-handler", () => ({
  default: class ClickHandler {
    handle(singleClick) {
      singleClick();
    }
  },
}));
vi.mock("../src/repositories/toDoListRepository", () => ({
  default: { update: vi.fn(), remove: vi.fn() },
}));
vi.mock("../src/repositories/repeatingEventRepository", () => ({
  default: { update: vi.fn(), remove: vi.fn() },
}));
vi.mock("../src/repositories/dbRepository", () => ({
  default: { get: vi.fn(), add: vi.fn(), update: vi.fn(), delete: vi.fn(), selectAll: vi.fn() },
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

import { Toast } from "bootstrap";
import toDoListRepository from "../src/repositories/toDoListRepository";
import notifications from "../src/helpers/notifications";
import toDoModal from "../src/views/toDoModal/toDoModal.vue";

function createStore({ config = {}, todoLists = {}, cTodoListIds = [] } = {}) {
  return {
    getters: {
      config: {
        language: "en",
        customList: true,
        calendar: true,
        fullscreenToDoModal: false,
        weekStartOnMonday: true,
        autoReorderTasks: false,
        moveCompletedTaskToBottom: true,
        moveCompletedSubTaskToBottom: true,
        ...config,
      },
      todoLists,
      cTodoListIds,
      selectedDates: [],
      repeatingEventList: {},
    },
    commit: vi.fn(),
    dispatch: vi.fn(),
  };
}

function makeTask(overrides = {}) {
  return {
    text: "Task",
    checked: false,
    listId: "20260101",
    desc: "",
    subTaskList: [],
    color: "none",
    priority: 0,
    tags: [],
    time: null,
    alarm: false,
    repeatingEvent: null,
    ...overrides,
  };
}

let wrapper;

function mountModal(store = createStore()) {
  wrapper = shallowMount(toDoModal, {
    props: { selectedTodo: null },
    global: {
      mocks: {
        $store: store,
        $t: (key) => key,
      },
      directives: {
        "keyboard-click": {},
      },
    },
  });
  return wrapper;
}

function setupTodo(modal, { task = makeTask(), list = [task], index = 0, store = createStore() } = {}) {
  modal.vm.todoList = list;
  modal.vm.todo = task;
  modal.vm.index = index;
  return { task, list, store };
}

describe("toDoModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const id of ["taskRemoved", "taskDuplicated"]) {
      const element = document.createElement("div");
      element.id = id;
      document.body.appendChild(element);
    }
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    for (const id of ["taskRemoved", "taskDuplicated"]) {
      document.getElementById(id)?.remove();
    }
  });

  it("adds and removes sub-tasks and persists the list", () => {
    const modal = mountModal();
    const task = makeTask();
    const list = [task];
    setupTodo(modal, { task, list });

    modal.vm.newSubTask.text = "First step";
    modal.vm.addSubTask();

    expect(task.subTaskList).toEqual([{ text: "First step", checked: false, editing: false }]);
    expect(toDoListRepository.update).toHaveBeenCalledWith("20260101", list);
    expect(modal.vm.newSubTask.text).toBe("");

    modal.vm.removeSubTask(0);

    expect(task.subTaskList).toEqual([]);
    expect(toDoListRepository.update).toHaveBeenCalledTimes(2);
  });

  it("finishes editing a sub-task and updates the list", () => {
    const modal = mountModal();
    const task = makeTask({ subTaskList: [{ text: "Step", checked: false, editing: true }] });
    setupTodo(modal, { task, list: [task] });

    modal.vm.doneEditSubTask(0);

    expect(task.subTaskList[0].editing).toBe(false);
    expect(toDoListRepository.update).toHaveBeenCalled();
  });

  it("serializes a task with notes and subtasks to text", () => {
    const modal = mountModal();
    setupTodo(modal, {
      task: makeTask({
        text: "Plan trip",
        desc: "Book hotel",
        subTaskList: [{ text: "Flights" }, { text: "Visa" }],
      }),
    });

    const text = modal.vm.todoToString();

    expect(text).toContain("Plan trip");
    expect(text).toContain("todoDetails.notes");
    expect(text).toContain("Book hotel");
    expect(text).toContain("- Flights");
    expect(text).toContain("- Visa");
  });

  it("updates time and alarm state", () => {
    const modal = mountModal();
    const task = makeTask({ time: "10:00", alarm: true });
    setupTodo(modal, { task, list: [task] });

    modal.vm.changeTime("11:30");
    expect(task.time).toBe("11:30");
    expect(task.alarm).toBe(true);
    expect(toDoListRepository.update).toHaveBeenCalledTimes(1);

    modal.vm.changeTime(null);
    expect(task.time).toBeNull();
    expect(task.alarm).toBe(false);

    modal.vm.changeAlarm();
    expect(task.alarm).toBe(false);

    task.time = "08:00";
    modal.vm.changeAlarm();
    expect(task.alarm).toBe(true);
  });

  it("resets the repeating event when a normal update is made", () => {
    const modal = mountModal();
    const task = makeTask({ repeatingEvent: "event-1" });
    setupTodo(modal, { task, list: [task] });

    modal.vm.updateTodo();

    expect(task.repeatingEvent).toBeNull();
    expect(notifications.refreshDayNotifications).toHaveBeenCalledWith(modal.vm, "20260101");
    expect(toDoListRepository.update).toHaveBeenCalledWith("20260101", [task]);
  });

  it("duplicates a task without copying its repeating event", () => {
    const store = createStore();
    const modal = mountModal(store);
    const task = makeTask({
      text: "Original",
      checked: true,
      desc: "Notes",
      subTaskList: [{ text: "Sub", checked: false }],
      time: "09:00",
      alarm: true,
      repeatingEvent: "event-1",
    });
    const list = [{ text: "Original", repeatingEvent: "event-1" }];
    setupTodo(modal, { task, list, store });
    store.getters.todoLists["20260101"] = list;

    modal.vm.duplicateTodo();

    expect(store.commit).toHaveBeenCalledWith(
      "addTodo",
      expect.objectContaining({
        text: "Original",
        checked: true,
        desc: "Notes",
        time: "09:00",
        alarm: true,
        repeatingEvent: null,
      })
    );
    expect(toDoListRepository.update).toHaveBeenCalledWith("20260101", list);
    expect(Toast.getOrCreateInstance).toHaveBeenCalledWith(document.getElementById("taskDuplicated"));
  });

  it("moves a completed task to the end when configured", () => {
    const store = createStore({ config: { moveCompletedTaskToBottom: true } });
    const modal = mountModal(store);
    const first = makeTask({ text: "First", checked: true });
    const second = makeTask({ text: "Second", checked: false });
    const list = [first, second];
    setupTodo(modal, { task: first, list, index: 0, store });

    modal.vm.checkTodo(true);

    expect(store.commit).toHaveBeenCalledWith("moveTodoToEnd", { toDoListId: "20260101", index: 0 });
    expect(modal.vm.index).toBe(1);
    expect(first.repeatingEvent).toBeNull();
    expect(toDoListRepository.update).toHaveBeenCalledWith("20260101", list);
  });

  it("removes the task, stores undo data and shows the toast", () => {
    const store = createStore();
    const modal = mountModal(store);
    const task = makeTask();
    const list = [task];
    setupTodo(modal, { task, list, store });
    store.getters.todoLists["20260101"] = list;

    modal.vm.removeTodo();

    expect(store.commit).toHaveBeenCalledWith("setUndoElement", { type: "task", todo: task, index: 0 });
    expect(store.commit).toHaveBeenCalledWith("removeTodo", { toDoListId: "20260101", index: 0 });
    expect(Toast.getOrCreateInstance).toHaveBeenCalledWith(document.getElementById("taskRemoved"));
  });

  it("loads selected task data and fills defaults for legacy tasks", async () => {
    const legacy = { text: "Legacy", checked: false, listId: "20260101" };
    const store = createStore({ todoLists: { "20260101": [legacy] } });
    const modal = mountModal(store);

    await modal.setProps({ selectedTodo: { toDo: legacy, index: 0 } });
    await nextTick();

    expect(modal.vm.todo).toEqual({
      text: "Legacy",
      checked: false,
      listId: "20260101",
      desc: "",
      subTaskList: [],
      color: "none",
      priority: 0,
      tags: [],
      time: null,
      alarm: false,
      repeatingEvent: null,
    });
    expect(modal.vm.todo).toMatchObject({
      text: "Legacy",
      desc: "",
      subTaskList: [],
      color: "none",
      priority: 0,
      tags: [],
      time: null,
      alarm: false,
      repeatingEvent: null,
    });
    expect(modal.vm.showingCalendar).toBe(true);
    expect(modal.vm.index).toBe(0);
  });

  it("resolves custom list names when opening a custom list task", async () => {
    const task = makeTask({ listId: "work" });
    const store = createStore({
      todoLists: { work: [task] },
      cTodoListIds: [{ listId: "work", listName: "Work" }],
    });
    const modal = mountModal(store);

    await modal.setProps({ selectedTodo: { toDo: task, index: 0 } });
    await nextTick();

    expect(modal.vm.showingCalendar).toBe(false);
    expect(modal.vm.pickedCList).toBe("work");
    expect(modal.vm.pickedCListName).toBe("Work");
  });
});
