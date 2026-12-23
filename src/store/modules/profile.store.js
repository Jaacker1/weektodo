import profileRepository from "../../repositories/profileRepository";

export default {
  namespaced: true,
  state: () => ({
    profiles: [],
    activeProfile: null,
  }),
  mutations: {
    loadProfiles(state, { profiles, activeProfile }) {
      state.profiles = profiles;
      state.activeProfile = activeProfile;
    },
    setProfiles(state, profiles) {
      state.profiles = profiles;
    },
    setActiveProfile(state, activeProfile) {
      state.activeProfile = activeProfile;
    },
  },
  actions: {
    init({ commit }) {
      profileRepository.ensureInitialized();
      commit("loadProfiles", {
        profiles: profileRepository.list(),
        activeProfile: profileRepository.getActive(),
      });
    },
    async create({ commit }, name) {
      const profile = profileRepository.create(name);
      commit("setProfiles", profileRepository.list());
      return profile;
    },
    async rename({ commit }, { id, name }) {
      const profile = profileRepository.rename(id, name);
      commit("setProfiles", profileRepository.list());
      commit("setActiveProfile", profileRepository.getActive());
      return profile;
    },
    /** Switches the active profile; the caller must reload the app afterwards. */
    switchTo({ commit }, id) {
      if (!profileRepository.setActive(id)) return false;
      commit("setActiveProfile", profileRepository.getActive());
      return true;
    },
    /**
     * Deletes a profile and purges its data (IndexedDB + scoped localStorage).
     * Refuses to delete the last remaining profile.
     */
    async remove({ commit }, id) {
      if (!profileRepository.remove(id)) return false;
      await profileRepository.purgeData(id);
      commit("setProfiles", profileRepository.list());
      commit("setActiveProfile", profileRepository.getActive());
      return true;
    },
  },
  getters: {
    profiles: (state) => state.profiles,
    activeProfile: (state) => state.activeProfile,
  },
};