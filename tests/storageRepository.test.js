import { beforeEach, describe, expect, it } from "vitest";
import storageRepository from "../src/repositories/storageRepository";

describe("storageRepository", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("round-trips JSON values", () => {
    storageRepository.set("config", { language: "es" });
    expect(storageRepository.get("config")).toEqual({ language: "es" });
  });

  it("returns null instead of throwing on corrupt JSON", () => {
    localStorage.setItem("config", "{not json");
    expect(storageRepository.get("config")).toBeNull();
  });

  it("cleans only application keys", () => {
    localStorage.setItem("config", "{}");
    localStorage.setItem("customTodoListIds", "[]");
    localStorage.setItem("unrelated", "keep");

    storageRepository.clean();

    expect(localStorage.getItem("config")).toBeNull();
    expect(localStorage.getItem("customTodoListIds")).toBeNull();
    expect(localStorage.getItem("unrelated")).toBe("keep");
  });

  it("exports only application keys", () => {
    localStorage.setItem("config", "{}");
    localStorage.setItem("customTodoListIds", "[]");
    localStorage.setItem("unrelated", "ignore");

    expect(storageRepository.as_json()).toEqual({
      config: "{}",
      customTodoListIds: "[]",
    });
  });
});
