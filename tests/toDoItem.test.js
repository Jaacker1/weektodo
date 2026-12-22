import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";

vi.mock("../src/repositories/toDoListRepository", () => ({
  default: { update: vi.fn(), remove: vi.fn() },
}));

import toDoListRepository from "../src/repositories/toDoListRepository";
import toDoItem from "../src/components/toDoItem.vue";

function createStore(overrides = {}) {
  const todoLists = overrides.todoLists || { "20260101": [] };
  const config = {
    compactView: true,
    notificationIndicator: true,
    language: "en",
    ...(overrides.config || {}),
  };
  return {
    getters: {
      config,
      todoLists,
    },
    commit: vi.fn(),
  };
}

function mountItem({ toDo = {}, store = createStore(), index = 0, toDoListId = "20260101" } = {}) {
  const task = {
    text: "Buy milk",
    checked: false,
    listId: toDoListId,
    desc: "",
    subTaskList: [],
    color: "none",
    priority: 0,
    tags: [],
    time: null,
    alarm: false,
    repeatingEvent: null,
    ...toDo,
  };
  return mount(toDoItem, {
    props: { toDo: task, index, toDoListId },
    global: { mocks: { $store: store } },
  });
}

describe("toDoItem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const active = document.createElement("div");
    active.id = "todo-item-active";
    document.body.appendChild(active);
  });

  afterEach(() => {
    document.getElementById("todo-item-active")?.remove();
  });

  it("renders the task text and unchecked icon", () => {
    const wrapper = mountItem();

    expect(wrapper.text()).toContain("Buy milk");
    expect(wrapper.find(".circle-icon").classes()).toContain("bi-circle");
    expect(wrapper.find(".item-text").classes()).not.toContain("checked-todo");
  });

  it("renders checked styling, colored icon and alarm indicator", () => {
    const wrapper = mountItem({
      toDo: { checked: true, color: "#ff0000", alarm: true },
    });

    expect(wrapper.find(".item-text").classes()).toContain("checked-todo");
    expect(wrapper.find(".circle-icon").classes()).toContain("bi-check-circle-fill");
    expect(wrapper.find(".alarm-indicator").classes()).toContain("show-alarm-indicator");
  });

  it("linkifies URLs in task text with safe link attributes", () => {
    const wrapper = mountItem({ toDo: { text: "Open https://example.com please" } });

    const link = wrapper.find("a");
    expect(link.exists()).toBe(true);
    expect(link.attributes("href")).toBe("https://example.com");
    expect(link.attributes("target")).toBe("_blank");
    expect(link.attributes("rel")).toContain("noopener");
  });

  it("shows formatted time only when the task has one", () => {
    const withoutTime = mountItem();
    expect(withoutTime.find(".item-time").text().trim()).toBe("");

    const withTime = mountItem({ toDo: { time: "09:30" } });
    expect(withTime.find(".item-time").text()).toContain("9:30");
  });

  it("commits active todo data on mouseenter", async () => {
    const store = createStore();
    const wrapper = mountItem({ store });

    await wrapper.find(".inline-todo-item").trigger("mouseenter");

    expect(store.commit).toHaveBeenCalledWith(
      "setActiveTodo",
      expect.objectContaining({
        index: 0,
        toDoListId: "20260101",
        toDo: expect.objectContaining({ text: "Buy milk" }),
      })
    );
    expect(document.getElementById("todo-item-active").style.display).toBe("block");
  });

  it("saves edits with updateTodo and repository update on blur", async () => {
    const store = createStore({ todoLists: { "20260101": [{ text: "Buy milk" }] } });
    const wrapper = mountItem({ store });

    await wrapper.setData({ editing: true, text: "Buy oat milk" });
    await wrapper.find("input.edit").trigger("blur");

    expect(store.commit).toHaveBeenCalledWith("updateTodo", {
      toDoListId: "20260101",
      index: 0,
      text: "Buy oat milk",
    });
    expect(toDoListRepository.update).toHaveBeenCalledWith("20260101", store.getters.todoLists["20260101"]);
    expect(wrapper.vm.editing).toBe(false);
  });

  it("cancels edits and restores the original text on escape", async () => {
    const wrapper = mountItem();
    await wrapper.setData({ editing: true, text: "Changed" });

    await wrapper.find("input.edit").trigger("keyup.esc");

    expect(wrapper.vm.editing).toBe(false);
    expect(wrapper.vm.text).toBe("Buy milk");
  });
});
