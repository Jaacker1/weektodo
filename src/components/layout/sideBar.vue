<template>
  <div class="side-bar">
    <img
      class="logo"
      :src="'img/logo-color.svg'"
      width="42"
      height="42"
      alt="WeekTodo Logo"
      data-bs-toggle="modal"
      data-bs-target="#aboutModal"
      :title="$t('about.about')"
      :aria-label="$t('about.about')"
      v-keyboard-click
    />
    <img
      class="logo logo-white"
      :src="'img/logo-white.svg'"
      width="42"
      height="42"
      alt="WeekTodo Logo"
      data-bs-toggle="modal"
      data-bs-target="#aboutModal"
      :title="$t('about.about')"
      :aria-label="$t('about.about')"
      v-keyboard-click
    />
    <i
      v-if="showCalendar"
      class="bi-house"
      @click="setTodayDate"
      :title="$t('ui.today')"
      :aria-label="$t('ui.today')"
      v-keyboard-click
    ></i>
    <i
      class="bi-search"
      data-bs-toggle="modal"
      data-bs-target="#searchModal"
      :title="$t('ui.search')"
      :aria-label="$t('ui.search')"
      v-keyboard-click
    ></i>
    <i
      class="bi-graph-up"
      data-bs-toggle="modal"
      data-bs-target="#statsModal"
      :title="$t('ui.statistics')"
      :aria-label="$t('ui.statistics')"
      v-keyboard-click
    ></i>
    <i
      class="bi-person-circle"
      data-bs-toggle="modal"
      data-bs-target="#profileModal"
      :title="$t('profiles.title')"
      :aria-label="$t('profiles.title')"
      v-keyboard-click
    ></i>
    <datepicker
      v-if="datepickerEnabled"
      id="side-bar-date-picker-input"
      v-model="pickedDate"
      :locale="language"
      :weekStartsOn="weekStartOnMonday"
      :aria-label="$t('ui.calendar')"
    />
    <i
      v-if="showCalendar"
      class="bi-calendar-event"
      @click="changeDate"
      :title="$t('ui.calendar')"
      :aria-label="$t('ui.calendar')"
      v-keyboard-click
    ></i>
    <!-- <i class="bi-search" :title="$t('donate.supportUs')"></i>
    <i class="bi-filter" :title="$t('donate.supportUs')" ></i> -->
    <i
      v-if="showCalendar"
      class="bi-arrow-repeat"
      :title="$t('ui.recurringTasks')"
      :aria-label="$t('ui.recurringTasks')"
      data-bs-toggle="modal"
      data-bs-target="#RecurrentEventsModal"
      v-keyboard-click
    >
    </i>
    <i
      v-if="showCustomList"
      class="bi bi-clipboard-plus"
      @click="newCustomTodoList"
      :title="$t('ui.newCustomList')"
      :aria-label="$t('ui.newCustomList')"
      v-keyboard-click
    ></i>
    <i
      v-if="showCustomList"
      class="bi bi-arrow-left-right"
      data-bs-target="#ReorderCustomListsModal"
      data-bs-toggle="modal"
      :title="$t('ui.reorderCustomLists')"
      :aria-label="$t('ui.reorderCustomLists')"
      v-keyboard-click
    ></i>
    <span style="flex-grow: 1"></span>
    <div class="dropend d-flex justify-content-center sidebar-extra-menu">
      <i
        class="bi-three-dots sidebar-icon align-self-center"
        type="button"
        data-bs-toggle="dropdown"
        :title="$t('ui.moreOptions')"
        :aria-label="$t('ui.moreOptions')"
        v-keyboard-click
      ></i>
      <ul class="dropdown-menu mx-3" :aria-label="$t('ui.moreOptions')">
        <li>
          <button class="dropdown-item" type="button" @click="print">
            <i class="bi-printer"></i> <span>{{ $t("ui.print") }} </span>
          </button>
        </li>
        <li>
          <hr class="dropdown-divider" />
        </li>
        <li>
          <a href="https://weektodo.me/support-us" target="_blank" rel="noopener noreferrer" class="dropdown-item" type="button">
            <i class="bi-gift"></i> <span>{{ $t("donate.supportUs") }}</span>
          </a>
        </li>
        <li>
          <button class="dropdown-item" type="button" data-bs-toggle="modal" data-bs-target="#aboutModal">
            <i class="bi-info-circle"></i> <span>{{ $t("about.about") }}</span>
          </button>
        </li>
      </ul>
    </div>

    <i
      class="bi-info-square"
      data-bs-toggle="modal"
      data-bs-target="#tipsModal"
      :title="$t('tips.tips')"
      :aria-label="$t('tips.tips')"
      v-keyboard-click
    ></i>
    <i
      class="bi-gear"
      data-bs-toggle="modal"
      data-bs-target="#configModal"
      :title="$t('settings.settings')"
      :aria-label="$t('settings.settings')"
      @click="openConfigModal"
      v-keyboard-click
    ></i>
  </div>
</template>

<script>
import dayjs from "../../helpers/dayjs";
import customToDoListIdsRepository from "../../repositories/customToDoListIdsRepository";
import toDoListRepository from "../../repositories/toDoListRepository";
import Datepicker from "vue3-datepicker";
import languageHelper from "../../helpers/languageHelper.js";

export default {
  name: "sideBar",
  emits: ["changeDate"],
  components: {
    Datepicker,
  },
  data() {
    return {
      pickedDate: new Date(),
      datepickerEnabled: false,
    };
  },
  mounted() {
    window.addEventListener("beforeprint", this.onBeforePrint);
    window.addEventListener("afterprint", this.onAfterPrint);
    window.addEventListener("weektodo:go-to-date", this.onGoToDate);
  },
  beforeUnmount() {
    window.removeEventListener("beforeprint", this.onBeforePrint);
    window.removeEventListener("afterprint", this.onAfterPrint);
    window.removeEventListener("weektodo:go-to-date", this.onGoToDate);
  },
  methods: {
    onBeforePrint: function () {
      const appContainer = document.getElementById("app-container");
      appContainer.classList.add("ready-to-print");
      if (this.$store.getters.config.darkTheme) appContainer.classList.remove("dark-theme");
    },
    onAfterPrint: function () {
      const appContainer = document.getElementById("app-container");
      appContainer.classList.remove("ready-to-print");
      if (this.$store.getters.config.darkTheme) appContainer.classList.add("dark-theme");
    },
    changeDate: function () {
      this.datepickerEnabled = true;
      this.$nextTick(function () {
        document.getElementById("side-bar-date-picker-input").click();
        document.getElementById("side-bar-date-picker-input").focus();
        document.getElementById("side-bar-date-picker-input").addEventListener("focusout", this.resetDatePicker);
        document.getElementById("side-bar-date-picker-input").onkeydown = function (evt) {
          evt.keyCode == 27 && document.getElementById("side-bar-date-picker-input").blur();
        };
      });
    },
    setTodayDate: function () {
      this.$emit("changeDate", dayjs().format("YYYYMMDD"));
    },
    onGoToDate: function (event) {
      this.$emit("changeDate", event.detail);
    },
    newCustomTodoList: function () {
      const customTodoListId = { listId: dayjs().format("YYYYMMDDTHHmmssS"), listName: "" };
      this.$store.commit("actionsCListCreatedUpdate", true);
      this.$store.commit("newCustomTodoList", customTodoListId);
      customToDoListIdsRepository.update(this.$store.getters.cTodoListIds);
      toDoListRepository.update(customTodoListId.listId, this.$store.getters.todoLists[customTodoListId.listId]);
    },
    resetDatePicker: function () {
      document.getElementById("side-bar-date-picker-input").removeEventListener("focusout", this.resetDatePicker);
      this.datepickerEnabled = false;
    },
    openConfigModal: function () {
      document.getElementById("config-general-tab").click();
    },
    print: function () {
      window.print();
    },
  },
  watch: {
    pickedDate: function (val) {
      if (this.datepickerEnabled) {
        document.getElementById("side-bar-date-picker-input").removeEventListener("focusout", this.resetDatePicker);
        this.datepickerEnabled = false;
        this.$emit("changeDate", dayjs(val).format("YYYYMMDD"));
        this.pickedDate = new Date();
      }
    },
  },
  computed: {
    showCustomList: function () {
      return this.$store.getters.config.customList;
    },
    showCalendar: function () {
      return this.$store.getters.config.calendar;
    },
    weekStartOnMonday: function () {
      return this.$store.getters.config.weekStartOnMonday ? 1 : 0;
    },
    language: function () {
      let lang = this.$store.getters.config.language;
      return languageHelper.getLanguagePack(lang);
    },
  },
};
</script>

<style scoped lang="scss">
.side-bar {
  width: 3.6rem;
  height: 100%;
  display: flex;
  flex-direction: column;
  float: left;
  background-color: #fcfcfc;
}

.side-bar > i:first-child {
  margin-bottom: 14px;
  margin-top: 8px;
}

.side-bar > i:first-child:hover {
  border-radius: unset;
  background-color: unset;
}

.side-bar > i,
.sidebar-icon {
  font-size: 1.25rem;
  padding: 10px;
  margin-bottom: 9px;
  align-self: center;
  cursor: pointer;
  transition: 0.4s cubic-bezier(0.2, 1, 0.1, 1);
}

.side-bar i:hover,
sidebar-icon:hover {
  border-radius: 6px;
  background-color: #eaecef;
  color: black;
}

.side-bar i:active,
sidebar-icon:active {
  background-color: #dddfe2;
}

.side-bar .logo {
  margin-bottom: 6px;
  margin-top: 10px;
  align-self: center;
  cursor: pointer;
}

.side-bar .logo-white {
  display: none;
}

.dark-theme {
  .side-bar .logo {
    display: none;
  }
  .side-bar .logo-white {
    display: block;
    opacity: 0.95;
  }
}

.dropdown-menu {
  font-size: 0.865rem;
  min-width: unset;
  border-radius: 8px;
  box-shadow: 0 2px 10px 0 rgba(0, 0, 0, 0.2);
  border: none;
  color: #3c3c3c;

  .dropdown-item {
    padding: 0.4rem 1.9rem 0.4rem 0.65rem;
  }

  .dropdown-divider {
    margin: 0.3rem;
  }

  i {
    font-size: 0.99rem;
    margin-right: 11px;
    display: inline-block;
  }
}

.dropdown-toggle-split {
  padding: 0px;
}

/*------------------------Dark Theme*------------------*/

.dark-theme .side-bar {
  background-color: #161b22;
  color: #ababab;
}

.dark-theme .side-bar i:hover {
  border-radius: 6px;
  background-color: #21262d;
  color: #dedede;
}

.dark-theme .side-bar i:active {
  background-color: #2e353d;
}
</style>
