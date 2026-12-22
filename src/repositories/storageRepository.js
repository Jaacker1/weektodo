const APP_KEYS = ["config", "customTodoListIds"];

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseJson(raw) {
  try {
    return JSON.parse(raw);
  } catch (error) {
    return undefined;
  }
}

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
    const source = isPlainObject(data) ? data : {};
    const rawConfig = typeof source.config === "string" ? source.config : null;
    const config = rawConfig === null ? undefined : parseJson(rawConfig);

    if (isPlainObject(config)) {
      localStorage.setItem("config", rawConfig);
    } else {
      localStorage.removeItem("config");
    }

    const rawIds = typeof source.customTodoListIds === "string" ? source.customTodoListIds : null;
    const ids = rawIds === null ? undefined : parseJson(rawIds);

    if (Array.isArray(ids)) {
      localStorage.setItem("customTodoListIds", rawIds);
    } else {
      localStorage.setItem("customTodoListIds", "[]");
    }
  },
};
