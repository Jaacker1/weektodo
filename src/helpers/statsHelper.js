import dayjs, { toDayjsLocale } from "./dayjs";

export default {
  /**
   * Computes daily completed/pending counts for the last N days (ending today).
   *
   * @param {Object} todoLists Map of listId -> array of tasks (as stored in "todo_lists").
   * @param {number} days Number of days to include (default 14).
   * @param {string} language App language code for day labels (default "en").
   * @returns {{ days: Array, totals: { completed: number, pending: number, total: number, rate: number } }}
   */
  compute(todoLists, days = 14, language = "en") {
    const dayIds = [];
    for (let i = days - 1; i >= 0; i--) {
      dayIds.push(dayjs().subtract(i, "d").format("YYYYMMDD"));
    }

    const perDay = dayIds.map((id) => {
      const counts = countTasks(todoLists && todoLists[id]);
      return {
        id,
        label: dayjs(id, "YYYYMMDD").locale(toDayjsLocale(language)).format("ddd D"),
        ...counts,
      };
    });

    const totals = perDay.reduce(
      (acc, day) => ({
        completed: acc.completed + day.completed,
        pending: acc.pending + day.pending,
        total: acc.total + day.total,
      }),
      { completed: 0, pending: 0, total: 0 }
    );

    totals.rate = totals.total > 0 ? Math.round((totals.completed / totals.total) * 100) : 0;

    return { days: perDay, totals };
  },

  /**
   * Longest streak of consecutive days (ending today or before) with at least one completed task.
   */
  streak(todoLists, maxDays = 365) {
    let streak = 0;
    for (let i = 0; i < maxDays; i++) {
      const id = dayjs().subtract(i, "d").format("YYYYMMDD");
      const counts = countTasks(todoLists && todoLists[id]);
      if (counts.completed > 0) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  },
};

function countTasks(tasks) {
  if (!Array.isArray(tasks)) return { completed: 0, pending: 0, total: 0 };
  const valid = tasks.filter((task) => task && typeof task.text === "string" && typeof task.checked === "boolean");
  const completed = valid.filter((task) => task.checked).length;
  return { completed, pending: valid.length - completed, total: valid.length };
}