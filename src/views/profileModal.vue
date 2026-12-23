<template>
  <div class="modal fade" id="profileModal" tabindex="-1" aria-labelledby="profileModalTitle" aria-hidden="true">
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header">
          <h6 class="modal-title" id="profileModalTitle">{{ $t("profiles.title") }}</h6>
          <button type="button" class="btn-close" data-bs-dismiss="modal" :aria-label="$t('todoDetails.close')"></button>
        </div>
        <div class="modal-body">
          <ul class="list-group profile-list">
            <li
              v-for="profile in profiles"
              :key="profile.id"
              class="list-group-item profile-item d-flex align-items-center"
              :class="{ active: profile.id === activeId }"
            >
              <i class="bi-person-circle me-2"></i>
              <span class="flex-grow-1 profile-name" :title="profile.name">{{ profile.name }}</span>
              <i
                v-if="profile.id !== activeId"
                class="bi-box-arrow-in-right profile-action"
                role="button"
                tabindex="0"
                :title="$t('profiles.switch')"
                :aria-label="$t('profiles.switch')"
                @click="switchTo(profile)"
                v-keyboard-click
              ></i>
              <i
                class="bi-pencil profile-action"
                role="button"
                tabindex="0"
                :title="$t('profiles.rename')"
                :aria-label="$t('profiles.rename')"
                @click="startRename(profile)"
                v-keyboard-click
              ></i>
              <i
                v-if="profiles.length > 1"
                class="bi-trash profile-action text-danger"
                role="button"
                tabindex="0"
                :title="$t('profiles.delete')"
                :aria-label="$t('profiles.delete')"
                @click="askDelete(profile)"
                v-keyboard-click
              ></i>
              <i v-if="profile.id === activeId" class="bi-check-circle profile-active" :title="$t('profiles.current')"></i>
            </li>
          </ul>

          <div class="input-group mt-3" v-if="creating">
            <input
              type="text"
              class="form-control"
              v-model="newName"
              :placeholder="$t('profiles.namePlaceholder')"
              maxlength="40"
              @keyup.enter="confirmCreate"
            />
            <button class="btn btn-primary" type="button" @click="confirmCreate">{{ $t("profiles.add") }}</button>
            <button class="btn btn-outline-secondary" type="button" @click="creating = false">{{ $t("ui.cancel") }}</button>
          </div>
          <button v-else class="btn btn-outline-primary w-100 mt-3" type="button" @click="creating = true">
            <i class="bi-plus-lg"></i> {{ $t("profiles.add") }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <confirm-modal
      id="profileDeleteConfirmModal"
      :title="$t('profiles.deleteConfirmTitle')"
      :text="$t('profiles.deleteConfirmText', { name: profileToDelete ? profileToDelete.name : '' })"
      :okText="$t('profiles.delete')"
      ico="bi-trash"
      @onOk="confirmDelete"
    ></confirm-modal>

    <confirm-modal
      id="profileSwitchConfirmModal"
      :title="$t('profiles.switchConfirmTitle')"
      :text="$t('profiles.switchConfirmText', { name: profileToSwitch ? profileToSwitch.name : '' })"
      :okText="$t('profiles.switch')"
      ico="bi-box-arrow-in-right"
      @onOk="confirmSwitch"
    ></confirm-modal>
</template>

<script>
import { Modal } from "bootstrap";
import confirmModal from "../components/confirmModal.vue";

export default {
  name: "profileModal",
  components: {
    confirmModal,
  },
  data() {
    return {
      creating: false,
      newName: "",
      profileToDelete: null,
      profileToSwitch: null,
    };
  },
  mounted() {
    this.$store.dispatch("profile/init");
  },
  methods: {
    switchTo(profile) {
      this.profileToSwitch = profile;
      Modal.getOrCreateInstance(document.getElementById("profileSwitchConfirmModal")).show();
    },
    confirmSwitch() {
      if (!this.profileToSwitch) return;
      this.$store.dispatch("profile/switchTo", this.profileToSwitch.id).then((ok) => {
        if (ok) window.location.reload();
      });
    },
    startRename(profile) {
      const name = window.prompt(this.$t("profiles.renamePrompt"), profile.name);
      if (name !== null) {
        this.$store.dispatch("profile/rename", { id: profile.id, name });
      }
    },
    askDelete(profile) {
      this.profileToDelete = profile;
      Modal.getOrCreateInstance(document.getElementById("profileDeleteConfirmModal")).show();
    },
    confirmDelete() {
      if (!this.profileToDelete) return;
      const id = this.profileToDelete.id;
      this.profileToDelete = null;
      this.$store.dispatch("profile/remove", id).then((ok) => {
        if (ok && id === this.activeId) window.location.reload();
      });
    },
    confirmCreate() {
      const name = this.newName.trim();
      if (!name) return;
      this.$store.dispatch("profile/create", name).then((profile) => {
        this.newName = "";
        this.creating = false;
        // Switch to the newly created profile so the user starts using it right away.
        this.$store.dispatch("profile/switchTo", profile.id).then(() => window.location.reload());
      });
    },
  },
  computed: {
    profiles() {
      return this.$store.getters["profile/profiles"];
    },
    activeId() {
      const active = this.$store.getters["profile/activeProfile"];
      return active ? active.id : null;
    },
  },
};
</script>

<style scoped>
.modal-content {
  border: none;
  border-radius: 0.4rem;
}

.dark-theme .modal-content {
  background-color: #21262d;
  border: 1px solid #30363d;
}

.profile-list {
  border-radius: 8px;
  max-height: 320px;
  overflow-y: auto;
}

.profile-item {
  gap: 6px;
}

.profile-item.active {
  background-color: rgba(114, 78, 156, 0.1);
}

.dark-theme .profile-item.active {
  background-color: rgba(147, 110, 203, 0.15);
}

.profile-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-action {
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
}

.profile-action:hover {
  background-color: #eaecef;
}

.dark-theme .profile-action:hover {
  background-color: #2e353d;
}

.profile-active {
  color: #6f42c1;
}
</style>