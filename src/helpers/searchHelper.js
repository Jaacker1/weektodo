import dayjs, { toDayjsLocale } from "./dayjs";

const DAY_ID_PATTERN = /^\d{8}$/;

export default {
  /**
   * Searches tasks across all lists (week days and custom lists).
   *
   * @param {Object} todoLists Map of listId -> array of tasks (as stored in "todo_lists").
   * @param {Array} customLists Array of {listId, listName} for custom lists.
   * @param {string} query Free-text query.
   * @returns {Array} of {listId, listType, label, sortKey, task, matchedIn}
   */
  search(todoLists, customLists, query, language = "en") {
    const q = normalize(query);
    if (!q) return [];

    const results = [];
    for (const [listId, tasks] of Object.entries(todoLists || {})) {
      if (!Array.isArray(tasks)) continue;
      const meta = listMeta(listId, customLists || [], language);
      for (const task of tasks) {
        if (!task || typeof task.text !== "string") continue;
        const matchedIn = matchScore(task, q);
        if (matchedIn === null) continue;
        results.push({ ...meta, listId, task, matchedIn });
      }
    }

    results.sort((a, b) => {
      if (a.matchedIn !== b.matchedIn) return a.matchedIn - b.matchedIn;
      if (a.sortKey !== b.sortKey) return a.sortKey < b.sortKey ? -1 : 1;
      return a.task.text.localeCompare(b.task.text);
    });
    return results;
  },
};

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim();
}

function listMeta(listId, customLists, language) {
  if (DAY_ID_PATTERN.test(listId)) {
    return {
      listType: "day",
      label: dayjs(listId, "YYYYMMDD").locale(toDayjsLocale(language)).format("LL"),
      sortKey: listId,
    };
  }
  const custom = customLists.find(
    (list) => String(list.listId) === String(listId)
  );
  return {
    listType: "custom",
    label: custom ? custom.listName : String(listId),
    sortKey: "z" + (custom ? custom.listName : String(listId)),
  };
}

function matchScore(task, q) {
  const text = normalize(task.text);
  if (!text) return null;
  if (text.startsWith(q)) return 0;
  if (text.includes(q)) return 1;

  const desc = normalize(task.desc);
  if (desc && desc.includes(q)) return 2;

  const subtasks = Array.isArray(task.subTaskList) ? task.subTaskList : [];
  if (subtasks.some((sub) => normalize(sub && sub.text).includes(q))) return 3;

  return null;
}