import dbRepository from "../../repositories/dbRepository";

const state = {
  repeatingEventList: {},
  repeatingEventByDate: {},
};

const getters = {
  repeatingEventList(state) {
    return state.repeatingEventList;
  },
  repeatingEventByDate(state) {
    return state.repeatingEventByDate;
  },
};

const mutations = {
  loadRepeatingEvent(state, repeatingEvent) {
    state.repeatingEventList[repeatingEvent.id] = repeatingEvent;
  },
  updateRepeatingEvent(state, obj) {
    state.repeatingEventList[obj.key] = obj.val;
  },
  removeRepeatingEvent(state, id) {
    delete state.repeatingEventList[id];
  },
  loadRepeatingEventList(state, repeatingEventList) {
    state.repeatingEventList = repeatingEventList;
  },
  loadRepeatingEventGeneratedByDate(state, obj) {
    state.repeatingEventByDate[obj.key] = obj.val ? obj.val : {};
  },
};

const actions = {
  async loadRepeatingEvent({ commit }, repeatingEventId) {
    try {
      const repeatingEvent = await dbRepository.get("repeating_events", repeatingEventId);
      if (repeatingEvent) commit("loadRepeatingEvent", repeatingEvent);
    } catch (error) {
      console.error("Error loading repeating event", repeatingEventId, error);
    }
  },
  async loadAllRepeatingEvent({ commit }) {
    try {
      const repeatingEvents = await dbRepository.selectAll("repeating_events");
      commit("loadRepeatingEventList", repeatingEvents);
    } catch (error) {
      console.error("Error loading repeating events", error);
      commit("loadRepeatingEventList", {});
    }
  },
  async loadRepeatingEventGeneratedByDate({ commit }, date) {
    try {
      const re_list = await dbRepository.get("repeating_events_by_date", date);
      commit("loadRepeatingEventGeneratedByDate", { key: date, val: re_list });
    } catch (error) {
      console.error("Error loading repeating events by date", date, error);
      commit("loadRepeatingEventGeneratedByDate", { key: date, val: null });
    }
  },
};

export default {
  namespaced: false,
  state,
  getters,
  actions,
  mutations,
};
