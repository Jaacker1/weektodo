import dbRepository from "./dbRepository";

export default {
  update(toDoListId, toDoList) {
    return dbRepository.update("todo_lists", toDoListId, toDoList).catch((error) => {
      console.error("Error updating todo list", error);
    });
  },
  updateMany(entries) {
    return dbRepository.updateMany("todo_lists", entries).catch((error) => {
      console.error("Error updating todo lists", error);
    });
  },
  remove(toDoListId) {
    return dbRepository.delete("todo_lists", toDoListId).catch((error) => {
      console.error("Error removing todo list", error);
    });
  },
};
