import dbRepository from "./dbRepository";

export default {
  update(date, generatedRepeatingEvents) {
    return dbRepository.update("repeating_events_by_date", date, generatedRepeatingEvents).catch((error) => {
      console.error("Error updating repeating events by date", error);
    });
  },
  remove(date) {
    return dbRepository.delete("repeating_events_by_date", date).catch((error) => {
      console.error("Error removing repeating events by date", error);
    });
  },
};
