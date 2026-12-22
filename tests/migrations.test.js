import { beforeEach, describe, expect, it } from "vitest";
import migrations from "../src/migrations/migrations";
import configRepository from "../src/repositories/configRepository";
import storageRepository from "../src/repositories/storageRepository";
import dayjs from "../src/helpers/dayjs";

describe("config migrations", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("is a no-op for a current config with all fields", () => {
    const current = { ...configRepository.load(), reportErrors: false };
    storageRepository.set("config", current);
    const before = JSON.stringify(storageRepository.get("config"));

    migrations.migrate();

    expect(JSON.stringify(storageRepository.get("config"))).toBe(before);
  });

  it("adds defaults to a legacy config missing newer fields", () => {
    storageRepository.set("config", { language: "es", firstTimeOpen: false, version: "1.0.0" });

    migrations.migrate();

    const config = configRepository.load();
    expect(config).toMatchObject({
      language: "es",
      firstTimeOpen: false,
      version: "1.0.0",
      checkUpdates: true,
      calendar: true,
      zoom: 100,
      columns: 5,
      calendarHeight: "calc(50% - 50px)",
      notificationOnStartup: true,
      notificationSound: "pop",
      openOnStartup: true,
      runInBackground: true,
      moveOldTasks: true,
      InitialDonateModalShown: false,
      mainDividerPosition: 1,
      darkTrayIcon: false,
      importing: false,
      reportErrors: false,
      customColumns: 5,
      compactView: true,
      startCalendarYesterday: true,
      notificationIndicator: true,
      autoReorderTasks: false,
      moveCompletedTaskToBottom: true,
      fullscreenToDoModal: false,
      moveCompletedSubTaskToBottom: true,
      weekStartOnMonday: true,
    });
    expect(config.dateToShowInitialDonateModal).toBe(dayjs().add(15, "d").format("YYYY-MM-DD"));
    expect(config.lastDayOpened).toBe(dayjs().format("YYYY-MM-DD"));
  });

  it("preserves user values that are already present", () => {
    const existing = {
      ...configRepository.load(),
      language: "fr",
      checkUpdates: false,
      calendar: false,
      zoom: 120,
      columns: 7,
      calendarHeight: "300px",
      notificationOnStartup: false,
      notificationSound: "bell",
      openOnStartup: false,
      runInBackground: false,
      moveOldTasks: false,
      mainDividerPosition: 0,
      darkTrayIcon: true,
      reportErrors: true,
      customColumns: 7,
      compactView: false,
    };
    storageRepository.set("config", existing);

    migrations.migrate();

    expect(configRepository.load()).toEqual(existing);
  });

  it("is idempotent when run repeatedly", () => {
    storageRepository.set("config", { language: "en" });

    migrations.migrate();
    const afterFirst = JSON.stringify(configRepository.load());
    migrations.migrate();
    migrations.migrate();

    expect(JSON.stringify(configRepository.load())).toBe(afterFirst);
  });

  it("restores each migrated field group when its marker field is missing", () => {
    const cases = [
      { remove: ["checkUpdates"], expected: { checkUpdates: true } },
      {
        remove: ["calendar", "zoom", "columns", "calendarHeight"],
        expected: { calendar: true, zoom: 100, columns: 5, calendarHeight: "calc(50% - 50px)" },
      },
      {
        remove: ["notificationOnStartup", "notificationSound", "openOnStartup"],
        expected: { notificationOnStartup: true, notificationSound: "pop", openOnStartup: true },
      },
      {
        remove: ["runInBackground", "moveOldTasks"],
        expected: { runInBackground: true, moveOldTasks: true },
      },
      { remove: ["mainDividerPosition"], expected: { mainDividerPosition: 1 } },
      { remove: ["darkTrayIcon"], expected: { darkTrayIcon: false, importing: false } },
      {
        remove: ["reportErrors", "customColumns", "compactView", "startCalendarYesterday", "notificationIndicator"],
        expected: {
          reportErrors: false,
          customColumns: 5,
          compactView: true,
          startCalendarYesterday: true,
          notificationIndicator: true,
        },
      },
      {
        remove: ["fullscreenToDoModal", "moveCompletedSubTaskToBottom", "weekStartOnMonday"],
        expected: { fullscreenToDoModal: false, moveCompletedSubTaskToBottom: true, weekStartOnMonday: true },
      },
      { remove: ["lastDayOpened"], expected: { lastDayOpened: dayjs().format("YYYY-MM-DD") } },
    ];

    for (const { remove, expected } of cases) {
      const config = configRepository.load();
      for (const key of remove) delete config[key];
      storageRepository.set("config", config);

      migrations.migrate();

      const migrated = configRepository.load();
      for (const [key, value] of Object.entries(expected)) {
        expect(migrated[key], key).toEqual(value);
      }
    }
  });
});
