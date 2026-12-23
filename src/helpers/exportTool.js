import storageRepository from "../repositories/storageRepository";
import dbRepository from "../repositories/dbRepository";
import { Toast, Modal } from "bootstrap";
import migrations from "../migrations/migrations";
import electronBridge, { isElectron } from "./electronBridge";

export default {
  async export(profileName) {
    const suffix = profileName ? `-${sanitizeFilename(profileName)}` : "";
    const filename = `WeekToDoBackup${suffix}.wtdb`;
    try {
      const data = storageRepository.as_json();
      data.todoLists = await dbRepository.selectAll("todo_lists");
      data.repeating_events = await dbRepository.selectAll("repeating_events");
      data.repeating_events_by_date = await dbRepository.selectAll("repeating_events_by_date");
      createExportLink(filename, JSON.stringify(data));
    } catch (error) {
      console.error("Error exporting data", error);
      hideExportingModal();
    }
  },
  import(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const toast = Toast.getOrCreateInstance(document.getElementById("invalidFile"));
    if (typeof file.size === "number" && file.size > MAX_BACKUP_SIZE) {
      toast.show();
      return;
    }
    let fr = readFile(event.target.files);
    if (!fr) return;
    fr.onload = function () {
      try {
        var data = JSON.parse(fr.result);
        if (isValidBackup(data)) {
          importData(data);
          migrations.migrate();
        } else {
          toast.show();
        }
      } catch (e) {
        toast.show();
      }
    };
  },
  async clear() {
    if (isElectron()) {
      electronBridge.clearConfig();
    }

    storageRepository.clean();
    try {
      await dbRepository.clear("todo_lists");
      await dbRepository.clear("repeating_events");
      await dbRepository.clear("repeating_events_by_date");
    } catch (error) {
      console.error("Error clearing data", error);
    }
    location.reload();
  },
};

function hideExportingModal() {
  let exportingModal = Modal.getInstance(document.getElementById("exportingModal"));
  if (exportingModal) exportingModal.hide();
}

function createExportLink(filename, fileBody) {
  const blob = new Blob([fileBody], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  var element = document.createElement("a");
  element.setAttribute("href", url);
  element.setAttribute("download", filename);
  element.style.display = "none";
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
  setTimeout(function () {
    URL.revokeObjectURL(url);
    hideExportingModal();
  }, 1000);
}

const MAX_BACKUP_SIZE = 25 * 1024 * 1024;

export function sanitizeFilename(name) {
  return String(name)
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isPlainObjectMap(value, validateEntry) {
  if (!isPlainObject(value)) return false;
  return Object.values(value).every((entry) => validateEntry(entry));
}

export function isValidBackup(data) {
  if (!isPlainObject(data)) return false;
  if (typeof data.config !== "string") return false;
  let config;
  try {
    config = JSON.parse(data.config);
  } catch (e) {
    return false;
  }
  if (!isPlainObject(config)) return false;
  if (data.customTodoListIds !== undefined) {
    if (typeof data.customTodoListIds !== "string") return false;
    try {
      const ids = JSON.parse(data.customTodoListIds);
      if (!Array.isArray(ids) || !ids.every((id) => isPlainObject(id))) return false;
    } catch (e) {
      return false;
    }
  }
  if (!isPlainObjectMap(data.todoLists, (list) => Array.isArray(list) && list.every((task) => isPlainObject(task)))) {
    return false;
  }
  if (
    data.repeating_events !== undefined &&
    !isPlainObjectMap(data.repeating_events, (event) => isPlainObject(event) && isPlainObject(event.data))
  ) {
    return false;
  }
  if (
    data.repeating_events_by_date !== undefined &&
    !isPlainObjectMap(data.repeating_events_by_date, (entry) => isPlainObject(entry))
  ) {
    return false;
  }
  return true;
}

function readFile(files) {
  const fileList = files;
  var fr = null;
  if (fileList[0]) {
    fr = new FileReader();
    fr.readAsText(fileList[0]);
  }
  return fr;
}

async function importData(data) {
  importLocalStorageData(data);
  try {
    await importIndexedDbData(data, "todo_lists");
  } catch (error) {
    console.error("Error importing backup", error);
    location.reload();
  }
}

function importLocalStorageData(data) {
  storageRepository.clean();
  var configData = JSON.parse(data.config);
  configData.importing = true;
  data.config = JSON.stringify(configData);
  storageRepository.load_json(data);
}

async function importIndexedDbData(data, table) {
  await dbRepository.clear(table);

  let source;
  if (table === "todo_lists") {
    source = data.todoLists;
  } else if (table === "repeating_events") {
    if (!("repeating_events" in data)) {
      location.reload();
      return;
    }
    source = data.repeating_events;
  } else {
    source = data.repeating_events_by_date || {};
  }

  const keys = Object.keys(source);
  for (const key of keys) {
    await dbRepository.add(table, key, source[key]);
  }

  if (table === "todo_lists") {
    return importIndexedDbData(data, "repeating_events");
  }
  if (table === "repeating_events") {
    return importIndexedDbData(data, "repeating_events_by_date");
  }
  location.reload();
}
