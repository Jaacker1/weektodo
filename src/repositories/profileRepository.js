import storageRepository from "./storageRepository";

const PROFILES_KEY = "weekToDoProfiles";
const LEGACY_PROFILE_ID = "default";

function readRegistry() {
  const registry = storageRepository.getRaw(PROFILES_KEY);
  if (registry && Array.isArray(registry.profiles)) {
    return registry;
  }
  return null;
}

function writeRegistry(registry) {
  storageRepository.setRaw(PROFILES_KEY, registry);
}

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export default {
  LEGACY_PROFILE_ID,

  /**
   * Ensures a profile registry exists. On first run (legacy installs) a single
   * "default" profile is created whose storage scope maps to the legacy
   * unprefixed keys/DB, so existing data is preserved without migration.
   */
  ensureInitialized() {
    let registry = readRegistry();
    if (!registry || registry.profiles.length === 0) {
      registry = {
        profiles: [{ id: LEGACY_PROFILE_ID, name: "Default", createdAt: new Date().toISOString() }],
        activeProfileId: LEGACY_PROFILE_ID,
      };
      writeRegistry(registry);
    }
    if (!registry.profiles.some((p) => p.id === registry.activeProfileId)) {
      registry.activeProfileId = registry.profiles[0].id;
      writeRegistry(registry);
    }
    return registry;
  },

  list() {
    return this.ensureInitialized().profiles.slice();
  },

  getActiveId() {
    return this.ensureInitialized().activeProfileId;
  },

  getActive() {
    const registry = this.ensureInitialized();
    return registry.profiles.find((p) => p.id === registry.activeProfileId) || null;
  },

  create(name) {
    const registry = this.ensureInitialized();
    const profile = {
      id: createId(),
      name: name && name.trim() ? name.trim() : "Profile",
      createdAt: new Date().toISOString(),
    };
    registry.profiles.push(profile);
    writeRegistry(registry);
    return profile;
  },

  rename(id, name) {
    const registry = this.ensureInitialized();
    const profile = registry.profiles.find((p) => p.id === id);
    if (profile && name && name.trim()) {
      profile.name = name.trim();
      writeRegistry(registry);
    }
    return profile || null;
  },

  remove(id) {
    const registry = this.ensureInitialized();
    if (registry.profiles.length <= 1) return false; // never remove the last profile
    const index = registry.profiles.findIndex((p) => p.id === id);
    if (index === -1) return false;
    registry.profiles.splice(index, 1);
    if (registry.activeProfileId === id) {
      registry.activeProfileId = registry.profiles[0].id;
    }
    writeRegistry(registry);
    return true;
  },

  setActive(id) {
    const registry = this.ensureInitialized();
    if (!registry.profiles.some((p) => p.id === id)) return false;
    registry.activeProfileId = id;
    writeRegistry(registry);
    return true;
  },

  /** Deletes the storage (localStorage keys + IndexedDB database) of a profile. */
  async purgeData(id) {
    storageRepository.purgeProfile(id);
    if (id !== LEGACY_PROFILE_ID) {
      const dbName = "weekToDo__p_" + id;
      await new Promise((resolve) => {
        const request = indexedDB.deleteDatabase(dbName);
        request.onsuccess = () => resolve();
        request.onerror = () => resolve();
        request.onblocked = () => resolve();
      });
    } else {
      // Legacy/default profile: clear the contents of the shared database.
      await import("./dbRepository").then(async (db) => {
        for (const table of ["todo_lists", "repeating_events", "repeating_events_by_date"]) {
          await db.default.clear(table).catch(() => {});
        }
      });
    }
  },
};