import { describe, expect, it } from "vitest";
import tasksHelper from "../src/helpers/tasksHelper";

describe("tasksHelper.pendingTasksCount", () => {
  it("returns 0 for null or undefined lists", () => {
    expect(tasksHelper.pendingTasksCount(null)).toBe(0);
    expect(tasksHelper.pendingTasksCount(undefined)).toBe(0);
  });

  it("counts only unchecked tasks", () => {
    const list = [
      { text: "a", checked: false },
      { text: "b", checked: true },
      { text: "c", checked: false },
    ];
    expect(tasksHelper.pendingTasksCount(list)).toBe(2);
  });
});

describe("tasksHelper.reorderTasksList", () => {
  it("sorts unchecked first, timed before untimed, and ascending by time", () => {
    const list = [
      { text: "checked early", checked: true, time: "08:00" },
      { text: "untimed", checked: false, time: null },
      { text: "late", checked: false, time: "14:00" },
      { text: "early", checked: false, time: "09:00" },
    ];

    const result = tasksHelper.reorderTasksList(list);

    expect(result.map((t) => t.text)).toEqual(["early", "late", "untimed", "checked early"]);
  });

  it("keeps relative order of tasks with equal state and time", () => {
    const list = [
      { text: "first", checked: false, time: "10:00" },
      { text: "second", checked: false, time: "10:00" },
    ];

    expect(tasksHelper.reorderTasksList(list).map((t) => t.text)).toEqual(["first", "second"]);
  });
});
