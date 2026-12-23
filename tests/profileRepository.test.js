import { beforeEach, describe, expect, it } from "vitest";
import storageRepository from "../src/repositories/storageRepository";
import profileRepository from "../src/repositories/profileRepository";
import { currentDatabaseName } from "../src/repositories/dbRepository";

const PROFILES_KEY = "weekToDoProfiles";

function setActiveProfile(id) {
  const registry = JSON.parse(localStorage.getItem(PROFILES_KEY));
  registry.activeProfileId = id;
  localStorage.setItem(PROFILES_KEY, JSON.stringify(registry));
}

describe("profileRepository", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("ensureInitialized", () => {
    it("creates a legacy default profile on first run", () => {
      const registry = profileRepository.ensureInitialized();

      expect(registry.profiles).toHaveLength(1);
      expect(registry.profiles[0].id).toBe("default");
      expect(registry.profiles[0].name).toBe("Default");
      expect(registry.activeProfileId).toBe("default");
    });

    it("is idempotent", () => {
      const first = profileRepository.ensureInitialized();
      const second = profileRepository.ensureInitialized();

      expect(second.profiles).toHaveLength(1);
      expect(second.activeProfileId).toBe(first.activeProfileId);
    });

    it("repairs an active profile id that no longer exists", () => {
      localStorage.setItem(
        PROFILES_KEY,
        JSON.stringify({
          profiles: [{ id: "default", name: "Default", createdAt: "2024-01-01" }],
          activeProfileId: "ghost",
        })
      );

      const registry = profileRepository.ensureInitialized();
      expect(registry.activeProfileId).toBe("default");
    });
  });

  describe("create / rename / remove", () => {
    it("creates a new profile with a unique id", () => {
      profileRepository.ensureInitialized();
      const profile = profileRepository.create("Work");

      expect(profile.name).toBe("Work");
      expect(profile.id).not.toBe("default");
      expect(profileRepository.list()).toHaveLength(2);
    });

    it("trims profile names and falls back to a default name", () => {
      profileRepository.ensureInitialized();
      expect(profileRepository.create("  Work  ").name).toBe("Work");
      expect(profileRepository.create("   ").name).toBe("Profile");
    });

    it("renames a profile", () => {
      profileRepository.ensureInitialized();
      const profile = profileRepository.create("Work");
      profileRepository.rename(profile.id, "Office");

      expect(profileRepository.list().find((p) => p.id === profile.id).name).toBe("Office");
    });

    it("never removes the last profile", () => {
      profileRepository.ensureInitialized();
      expect(profileRepository.remove("default")).toBe(false);
      expect(profileRepository.list()).toHaveLength(1);
    });

    it("removes a profile and falls back to the first remaining one", () => {
      profileRepository.ensureInitialized();
      const profile = profileRepository.create("Work");
      profileRepository.setActive(profile.id);

      expect(profileRepository.remove(profile.id)).toBe(true);
      expect(profileRepository.list()).toHaveLength(1);
      expect(profileRepository.getActiveId()).toBe("default");
    });
  });

  describe("setActive", () => {
    it("rejects unknown profile ids", () => {
      profileRepository.ensureInitialized();
      expect(profileRepository.setActive("ghost")).toBe(false);
      expect(profileRepository.getActiveId()).toBe("default");
    });
  });
});

describe("profile-scoped storage", () => {
  beforeEach(() => {
    localStorage.clear();
    profileRepository.ensureInitialized();
  });

  it("legacy default profile uses unprefixed keys", () => {
    storageRepository.set("config", { language: "en" });

    expect(localStorage.getItem("config")).toBe('{"language":"en"}');
    expect(storageRepository.get("config")).toEqual({ language: "en" });
  });

  it("non-default profiles use prefixed keys and are isolated", () => {
    const profile = profileRepository.create("Work");

    storageRepository.set("config", { language: "en" });
    setActiveProfile(profile.id);

    storageRepository.set("config", { language: "de" });

    // The default profile's raw key is untouched by the scoped write.
    expect(localStorage.getItem("config")).toBe('{"language":"en"}');
    expect(localStorage.getItem(`config::p_${profile.id}`)).toBe('{"language":"de"}');
    expect(storageRepository.get("config")).toEqual({ language: "de" });

    setActiveProfile("default");
    expect(storageRepository.get("config")).toEqual({ language: "en" });
  });

  it("data does not leak between profiles", () => {
    profileRepository.ensureInitialized();
    storageRepository.set("customTodoListIds", [{ listId: "1" }]);

    const profile = profileRepository.create("Work");
    setActiveProfile(profile.id);
    expect(storageRepository.get("customTodoListIds")).toBeNull();

    storageRepository.set("customTodoListIds", [{ listId: "2" }]);
    setActiveProfile("default");
    expect(storageRepository.get("customTodoListIds")).toEqual([{ listId: "1" }]);
  });

  it("clean only clears the active profile's keys", () => {
    profileRepository.ensureInitialized();
    storageRepository.set("config", { language: "en" });

    const profile = profileRepository.create("Work");
    setActiveProfile(profile.id);
    storageRepository.set("config", { language: "de" });
    storageRepository.clean();

    expect(localStorage.getItem(`config::p_${profile.id}`)).toBeNull();
    setActiveProfile("default");
    expect(localStorage.getItem("config")).toBe('{"language":"en"}');
  });

  it("purgeProfile removes every scoped key of a profile", () => {
    profileRepository.ensureInitialized();
    storageRepository.set("config", { language: "en" });

    const profile = profileRepository.create("Work");
    setActiveProfile(profile.id);
    storageRepository.set("config", { language: "de" });
    storageRepository.set("customTodoListIds", []);

    storageRepository.purgeProfile(profile.id);

    expect(localStorage.getItem(`config::p_${profile.id}`)).toBeNull();
    expect(localStorage.getItem(`customTodoListIds::p_${profile.id}`)).toBeNull();
  });
});

describe("profile database name", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("uses the legacy database for the default profile", () => {
    profileRepository.ensureInitialized();
    expect(currentDatabaseName()).toBe("weekToDo");
  });

  it("uses a per-profile database for other profiles", () => {
    profileRepository.ensureInitialized();
    const profile = profileRepository.create("Work");
    setActiveProfile(profile.id);

    expect(currentDatabaseName()).toBe(`weekToDo__p_${profile.id}`);
  });

  it("falls back to the legacy database without a registry", () => {
    expect(currentDatabaseName()).toBe("weekToDo");
  });
});
