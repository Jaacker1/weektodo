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

  describe("load_json", () => {
    it("loads valid config and custom list ids", () => {
      storageRepository.load_json({
        config: '{"language":"es"}',
        customTodoListIds: '[{"id":1}]',
      });

      expect(localStorage.getItem("config")).toBe('{"language":"es"}');
      expect(localStorage.getItem("customTodoListIds")).toBe('[{"id":1}]');
    });

    it("removes config when it is missing or not a JSON object", () => {
      for (const config of [undefined, "", "{not json", "null", "[]", "123", 42, {}]) {
        localStorage.setItem("config", '{"language":"es"}');
        storageRepository.load_json({ config, customTodoListIds: "[]" });
        expect(localStorage.getItem("config")).toBeNull();
      }
    });

    it("falls back to an empty list when custom list ids are invalid", () => {
      for (const customTodoListIds of [undefined, "", "{not json", "null", "{}", "123", []]) {
        localStorage.setItem("customTodoListIds", '[{"id":1}]');
        storageRepository.load_json({ config: "{}", customTodoListIds });
        expect(localStorage.getItem("customTodoListIds")).toBe("[]");
      }
    });

    it("resets application keys when input is not an object", () => {
      localStorage.setItem("config", '{"language":"es"}');
      localStorage.setItem("customTodoListIds", '[{"id":1}]');
      localStorage.setItem("unrelated", "keep");

      storageRepository.load_json(null);

      expect(localStorage.getItem("config")).toBeNull();
      expect(localStorage.getItem("customTodoListIds")).toBe("[]");
      expect(localStorage.getItem("unrelated")).toBe("keep");
    });
  });
});
