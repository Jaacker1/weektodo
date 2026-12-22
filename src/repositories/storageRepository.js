const APP_KEYS = ["config", "customTodoListIds"];

export default {
  get(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? null : JSON.parse(raw);
    } catch (error) {
      console.warn(`Could not read localStorage key "${key}"`, error);
      return null;
    }
  },
  set(key, obj) {
    localStorage.setItem(key, JSON.stringify(obj));
  },
  remove(key) {
    localStorage.removeItem(key);
  },
  clean() {
    APP_KEYS.forEach((key) => localStorage.removeItem(key));
  },
  as_json() {
    const values = {};
    APP_KEYS.forEach((key) => {
      const value = localStorage.getItem(key);
      if (value !== null) values[key] = value;
    });
    return values;
  },
  load_json(data) {
    localStorage.setItem("config", data["config"]);
    localStorage.setItem("customTodoListIds", typeof data["customTodoListIds"] === "string" ? data["customTodoListIds"] : "[]");
  },
};
