const APP_KEYS = ["config", "customTodoListIds"];
const PROFILES_KEY = "weekToDoProfiles";
const LEGACY_PROFILE_ID = "default";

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

/**
 * Returns the id of the active profile by reading the (unscoped) profile
 * registry directly from localStorage. Reading it here avoids a circular
 * import with profileRepository. Falls back to the legacy profile so that
 * storage behaves normally before profile initialization.
 */
function getActiveProfileId() {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (raw) {
      const registry = parseJson(raw);
      if (isPlainObject(registry) && typeof registry.activeProfileId === "string") {
        return registry.activeProfileId;
      }
    }
  } catch (error) {
    // ignore and fall back
  }
  return LEGACY_PROFILE_ID;
}

/** Scopes a storage key to the active profile. Legacy profile uses raw keys. */
function scope(key) {
  const profileId = getActiveProfileId();
  if (!profileId || profileId === LEGACY_PROFILE_ID) return key;
  return `${key}::p_${profileId}`;
}

export default {
  getRaw(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return null;
      const parsed = parseJson(raw);
      return parsed === undefined ? null : parsed;
    } catch (error) {
      console.warn(`Could not read localStorage key "${key}"`, error);
      return null;
    }
  },
  setRaw(key, obj) {
    localStorage.setItem(key, JSON.stringify(obj));
  },
  get(key) {
    try {
      const raw = localStorage.getItem(scope(key));
      if (raw === null) return null;
      const parsed = parseJson(raw);
      return parsed === undefined ? null : parsed;
    } catch (error) {
      console.warn(`Could not read localStorage key "${key}"`, error);
      return null;
    }
  },
  set(key, obj) {
    localStorage.setItem(scope(key), JSON.stringify(obj));
  },
  remove(key) {
    localStorage.removeItem(scope(key));
  },
  clean() {
    APP_KEYS.forEach((key) => localStorage.removeItem(scope(key)));
  },
  as_json() {
    const values = {};
    APP_KEYS.forEach((key) => {
      const value = localStorage.getItem(scope(key));
      if (value !== null) values[key] = value;
    });
    return values;
  },
  load_json(data) {
    const source = isPlainObject(data) ? data : {};
    const rawConfig = typeof source.config === "string" ? source.config : null;
    const config = rawConfig === null ? undefined : parseJson(rawConfig);

    if (isPlainObject(config)) {
      localStorage.setItem(scope("config"), rawConfig);
    } else {
      localStorage.removeItem(scope("config"));
    }

    const rawIds = typeof source.customTodoListIds === "string" ? source.customTodoListIds : null;
    const ids = rawIds === null ? undefined : parseJson(rawIds);

    if (Array.isArray(ids)) {
      localStorage.setItem(scope("customTodoListIds"), rawIds);
    } else {
      localStorage.setItem(scope("customTodoListIds"), "[]");
    }
  },
  /** Permanently removes every scoped key belonging to a profile. */
  purgeProfile(profileId) {
    if (!profileId || profileId === LEGACY_PROFILE_ID) {
      APP_KEYS.forEach((key) => localStorage.removeItem(key));
      return;
    }
    APP_KEYS.forEach((key) => localStorage.removeItem(`${key}::p_${profileId}`));
  },
};