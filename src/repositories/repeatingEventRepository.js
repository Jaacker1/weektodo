import dbRepository from "./dbRepository";

export default {
  update(repeatingEventId, repeatingEvent) {
    return dbRepository.update("repeating_events", repeatingEventId, repeatingEvent).catch((error) => {
      console.error("Error updating repeating event", error);
    });
  },
  remove(repeatingEventId) {
    return dbRepository.delete("repeating_events", repeatingEventId).catch((error) => {
      console.error("Error removing repeating event", error);
    });
  },
};
