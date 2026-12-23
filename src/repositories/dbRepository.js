const DB_NAME = "weekToDo";
const DB_VERSION = 4;
const STORES = ["todo_lists", "repeating_events", "repeating_events_by_date"];

let dbPromise = null;

function openDatabase() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = function (event) {
        const db = event.target.result;
        STORES.forEach((storeName) => {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { autoIncrement: false });
          }
        });
      };

      request.onsuccess = function () {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        db.onclose = () => {
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = function () {
        console.error("error opening database " + (request.error && request.error.name));
        dbPromise = null;
        reject(request.error);
      };
    });
  }
  return dbPromise;
}

function runRequest(table, mode, operation) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        let transaction;
        try {
          transaction = db.transaction([table], mode);
        } catch (error) {
          dbPromise = null;
          reject(error);
          return;
        }

        const store = transaction.objectStore(table);
        let result;
        let request;

        try {
          request = operation(store);
        } catch (error) {
          reject(error);
          return;
        }

        request.onsuccess = () => {
          result = request.result;
        };
        request.onerror = () => reject(request.error);
        transaction.oncomplete = () => resolve(result);
        transaction.onerror = () => reject(transaction.error || request.error);
        transaction.onabort = () => reject(transaction.error || new Error("Transaction aborted"));
      })
  );
}

function runCursor(table, onCursor) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const transaction = db.transaction([table], "readonly");
        const store = transaction.objectStore(table);
        const request = store.openCursor();
        const result = {};

        request.onsuccess = () => {
          const cursor = request.result;
          if (cursor) {
            onCursor(result, cursor);
            cursor.continue();
          }
        };
        request.onerror = () => reject(request.error);
        transaction.oncomplete = () => resolve(result);
        transaction.onerror = () => reject(transaction.error || request.error);
        transaction.onabort = () => reject(transaction.error || new Error("Transaction aborted"));
      })
  );
}

export default {
  open() {
    return openDatabase();
  },
  get(table, id) {
    return runRequest(table, "readonly", (store) => store.get(id));
  },
  add(table, id, obj) {
    return runRequest(table, "readwrite", (store) => store.add(obj, id));
  },
  update(table, id, obj) {
    const copy = JSON.parse(JSON.stringify(obj));
    return runRequest(table, "readwrite", (store) => store.put(copy, id));
  },
  updateMany(table, entries) {
    return openDatabase().then(
      (db) =>
        new Promise((resolve, reject) => {
          let transaction;
          try {
            transaction = db.transaction([table], "readwrite");
          } catch (error) {
            dbPromise = null;
            reject(error);
            return;
          }

          const store = transaction.objectStore(table);
          for (const [id, obj] of entries) {
            const copy = JSON.parse(JSON.stringify(obj));
            store.put(copy, id);
          }

          transaction.oncomplete = () => resolve();
          transaction.onerror = () => reject(transaction.error);
          transaction.onabort = () => reject(transaction.error || new Error("Transaction aborted"));
        })
    );
  },
  delete(table, id) {
    return runRequest(table, "readwrite", (store) => store.delete(id));
  },
  selectAll(table) {
    return runCursor(table, (result, cursor) => {
      result[cursor.key] = cursor.value;
    });
  },
  clear(table) {
    return runRequest(table, "readwrite", (store) => store.clear());
  },
};
