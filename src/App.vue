<template>
  <input class="hidden-input-for-focus" type="text" />
  <div v-show="compatible" id="app-container" class="app-container" :class="{ 'dark-theme': darkTheme }">
    <div class="hidden-mobile app-body" :style="{ zoom: `${zoom}%` }">
      <splash-screen ref="splash"></splash-screen>
      <side-bar @change-date="setSelectedDate"></side-bar>

      <div class="h-100 d-flex flex-column">
        <div
          v-show="showCalendar"
          class="todo-lists-container"
          :style="resizableStyle"
          ref="calendarContainer"
          :class="{
            'full-screen': !showCustomList,
            'hidden-lists-container': hideTopListContainer,
            'full-screen-divider': hideBottomListContainer,
          }"
        >
          <i
            class="bi-chevron-left slider-btn"
            ref="weekLeft"
            @click="weekMoveLeft"
            :title="$t('ui.previousWeek')"
            :aria-label="$t('ui.previousWeek')"
            v-keyboard-click
          ></i>
          <div class="todo-slider weekdays" ref="weekListContainer">
            <to-do-list
              v-for="date in dates_array"
              :key="date"
              :id="date"
              :showCustomList="showCustomList"
              @todo-list-mounted="todoListMounted"
            >
            </to-do-list>
          </div>
          <i
            class="bi-chevron-right slider-btn"
            ref="weekRight"
            @click="weekMoveRight"
            :title="$t('ui.nextWeek')"
            :aria-label="$t('ui.nextWeek')"
            v-keyboard-click
          ></i>
        </div>

        <div
          v-show="showCustomList && showCalendar"
          class="main-horizontal-divider"
          id="resizer"
          :class="mainDividerPositionClass"
          @mousedown="resizerMouseDownHandler"
          @dblclick="resizerDblClick"
        >
          <div class="inner-main-horizontal-divider"></div>
          <div class="divider-icons-container">
            <i
              class="bi-chevron-up move-to-center-up divider-icons"
              @click="setDividerPosition(1)"
              :title="$t('ui.restorePanel')"
              :aria-label="$t('ui.restorePanel')"
              v-keyboard-click
            ></i>
            <i
              class="bi-chevron-up move-to-corner-up divider-icons"
              @click="setDividerPosition(2)"
              :title="$t('ui.maximizeListPanel')"
              :aria-label="$t('ui.maximizeListPanel')"
              v-keyboard-click
            ></i>
            <i
              class="bi-chevron-down move-to-center-down divider-icons"
              @click="setDividerPosition(1)"
              :title="$t('ui.restorePanel')"
              :aria-label="$t('ui.restorePanel')"
              v-keyboard-click
            ></i>
            <i
              class="bi-chevron-down move-to-corner-down divider-icons"
              @click="setDividerPosition(0)"
              :title="$t('ui.maximizeCalendarPanel')"
              :aria-label="$t('ui.maximizeCalendarPanel')"
              v-keyboard-click
            ></i>
          </div>
        </div>

        <div
          v-show="showCustomList"
          class="todo-lists-container"
          :class="{
            'full-screen': !showCalendar,
            'flex-grow-1': showCalendar,
            'hidden-lists-container': hideBottomListContainer,
          }"
        >
          <i
            class="bi-chevron-left slider-btn"
            @click="customMoveLeft"
            :style="{
              visibility: cTodoList.length > customColumns ? 'visible' : 'hidden',
            }"
            :title="$t('ui.scrollLeft')"
            :aria-label="$t('ui.scrollLeft')"
            v-keyboard-click
          ></i>
          <div class="todo-slider slides" ref="customListContainer">
            <to-do-list
              v-for="(cTodoList, index) in cTodoList"
              :key="cTodoList.listId"
              :id="cTodoList.listId"
              :customTodoList="true"
              :cTodoListIndex="index"
              :showCustomList="showCustomList"
              @todo-list-mounted="todoListMounted"
            ></to-do-list>
          </div>
          <i
            class="bi-chevron-right slider-btn"
            @click="customMoveRight"
            :style="{
              visibility: cTodoList.length > customColumns ? 'visible' : 'hidden',
            }"
            :title="$t('ui.scrollRight')"
            :aria-label="$t('ui.scrollRight')"
            v-keyboard-click
          ></i>
        </div>

        <div v-show="!showCustomList && !showCalendar" style="margin: auto">
          <img v-if="darkTheme" :src="'img/WeekToDoDarkLogo.webp'" alt="WeekToDo" />
          <img v-else :src="'img/WeekToDoLightLogo.webp'" alt="WeekToDo" />
        </div>
      </div>

      <remove-custom-list></remove-custom-list>
      <config-modal @change-columns="weekResetScroll" :configProp="$store.getters.config"></config-modal>
      <clear-data-modal></clear-data-modal>
      <clear-list-modal></clear-list-modal>
      <about-modal></about-modal>
      <donate-modal></donate-modal>
      <welcome-modal></welcome-modal>
      <tips-modal></tips-modal>
      <to-do-modal :selectedTodo="selectedTodo"></to-do-modal>
      <active-to-do :activeTodo="activeTodo"> </active-to-do>
      <recurrent-events-modal></recurrent-events-modal>
      <importing-modal :id="'importingModal'" :text="$t('settings.importing')"></importing-modal>
      <importing-modal :id="'exportingModal'" :text="$t('settings.exporting')"></importing-modal>
      <search-modal></search-modal>
      <stats-modal></stats-modal>

      <reorder-custom-lists-modal @reset-custom-list="resetCustomList"></reorder-custom-lists-modal>
      <profile-modal></profile-modal>
    </div>
    <div class="mobile d-flex flex-column justify-content-center align-items-center">
      <i class="bi-exclamation-diamond mb-4" style="font-size: 100px"></i>
      <h3 style="text-align: center">{{ $t("ui.mobileWarning") }}</h3>
    </div>

    <div class="position-fixed bottom-0 end-0 p-3" style="z-index: 1056">
      <toast-message
        id="versionChanges"
        :text="$t('ui.softwareUpdated')"
        :sub-text="$t('ui.seeChanges')"
        @subTextClick="seeChangeLog"
      ></toast-message>

      <toast-message
        id="newVersionAvailable"
        :text="$t('ui.newVersionAvailable')"
        :sub-text="$t('ui.download')"
        @subTextClick="downloadNewVersion"
      ></toast-message>

      <toast-message id="copiedAddress" :text="$t('donate.copiedAddres')"></toast-message>
    </div>
  </div>
  <div v-if="!compatible" class="compatible d-flex flex-column justify-content-center align-items-center p-5">
    <i class="bi-exclamation-diamond mb-4" style="font-size: 100px"></i>
    <h3 style="text-align: center">{{ $t("ui.compatible") }}</h3>
  </div>
</template>

<script>
import { defineAsyncComponent } from "vue";
import toDoList from "./components/toDoList";
import dayjs, { parseConfigDate, parseDateId, toDayjs } from "./helpers/dayjs";
import sideBar from "./components/layout/sideBar";
import customToDoListIdsRepository from "./repositories/customToDoListIdsRepository";
import splashScreen from "./components/splashScreen";
import configRepository from "./repositories/configRepository";
import { Modal, Toast } from "bootstrap";
import migrations from "./migrations/migrations";
import version_json from "./version.json";
import electronBridge, { isElectron } from "./helpers/electronBridge";
import notifications from "./helpers/notifications";
import repeatingEventRepository from "./repositories/repeatingEventRepository";
import toDoListRepository from "./repositories/toDoListRepository";
import toastMessage from "./components/toastMessage";
import activeToDo from "./components/activeToDo.vue";
import tasksHelper from "./helpers/tasksHelper";
import { setLocale } from "./i18n";

const removeCustomList = defineAsyncComponent(() => import("./components/confirmModals/removeCustomList"));
const configModal = defineAsyncComponent(() => import("./views/configModal"));
const aboutModal = defineAsyncComponent(() => import("./views/aboutModal"));
const donateModal = defineAsyncComponent(() => import("./views/donateModal"));
const welcomeModal = defineAsyncComponent(() => import("./views/welcomeModal"));
const toDoModal = defineAsyncComponent(() => import("./views/toDoModal/toDoModal"));
const tipsModal = defineAsyncComponent(() => import("./views/tipsModal"));
const clearDataModal = defineAsyncComponent(() => import("./components/confirmModals/clearDataModal.vue"));
const clearListModal = defineAsyncComponent(() => import("./components/confirmModals/clearListModal.vue"));
const importingModal = defineAsyncComponent(() => import("./views/importingModal.vue"));
const RecurrentEventsModal = defineAsyncComponent(() => import("./views/RecurrentEventsModal.vue"));
const ReorderCustomListsModal = defineAsyncComponent(() => import("./views/ReorderCustomListsModal.vue"));
const profileModal = defineAsyncComponent(() => import("./views/profileModal.vue"));
const searchModal = defineAsyncComponent(() => import("./views/searchModal.vue"));
const statsModal = defineAsyncComponent(() => import("./views/statsModal.vue"));

export default {
  name: "App",
  components: {
    donateModal,
    configModal,
    toDoList,
    sideBar,
    removeCustomList,
    splashScreen,
    aboutModal,
    welcomeModal,
    tipsModal,
    toDoModal,
    clearDataModal,
    RecurrentEventsModal,
    importingModal,
    ReorderCustomListsModal,
    clearListModal,
    profileModal,
    searchModal,
    statsModal,
    toastMessage,
    activeToDo,
  },
  data() {
    return {
      selected_date: null,
      cTodoList: this.$store.getters.cTodoListIds,
      calendarHeight: "calc(50% - 50px)",
      initialLoadCompleted: false,
      initialListToLoad: 0,
      initialListLoaded: 0,
      initialChecksRegistered: false,
      splashTimeout: null,
      documentReady: false,
    };
  },
  beforeCreate() {
    let config = configRepository.load();
    if (version_json.version != config.version) {
      migrations.migrate();
    }

    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission();
    }
    this.$store.commit("loadCustomTodoListsIds", customToDoListIdsRepository.load());
    this.$store.commit("loadConfig", configRepository.load());
    const language = this.$store.getters.config.language;
    setLocale(language);
    document.documentElement.lang = language;

    this.$store.dispatch("loadAllRepeatingEvent").then(
      function () {
        let totalDaysCount = parseInt(this.$store.getters.config.columns) + 2;
        let totalCustomListCount = this.$store.getters.cTodoListIds.length;
        this.initialListToLoad = totalDaysCount + totalCustomListCount;
        this.deleteOldRepeatingEvents();
        this.selected_date = dayjs().format("YYYYMMDD");
        this.$nextTick(() => {
          this.weekResetScroll();
        });
        this.$store.commit("loadRepeatingEventDateCache", this.$store.getters.repeatingEventList);
      }.bind(this)
    );
  },
  mounted() {
    this.$refs.weekListContainer.scrollLeft = this.todoListWidth();
    this.calendarHeight = this.$store.getters.config.calendarHeight;
    window.addEventListener("resize", this.weekResetScroll);
    document.onreadystatechange = this.handleDocumentReadyStateChange;
    window.addEventListener("keydown", this.handleGlobalShortcuts);

    if (isElectron()) {
      if (this.$store.getters.config.firstTimeOpen) electronBridge.showCurrentWindow();
      electronBridge.matchOpenOnStartup(this.$store.getters.config.openOnStartup);
    }

    if (this.$store.getters.config.importing) {
      this.$store.commit("updateConfig", { val: false, key: "importing" });
      configRepository.update(this.$store.getters.config);
      if (isElectron()) {
        this.syncElectronConfig();
      }
    }

    this.resetAppOnDayChange();
  },
  beforeUnmount() {
    window.removeEventListener("resize", this.weekResetScroll);
    window.removeEventListener("keydown", this.handleGlobalShortcuts);
    document.removeEventListener("mousemove", this.resizerMouseMoveHandler);
    document.removeEventListener("mouseup", this.resizerMouseUpHandler);
    clearTimeout(this.splashTimeout);
    if (document.onreadystatechange === this.handleDocumentReadyStateChange) {
      document.onreadystatechange = null;
    }
    if (this.initialChecksRegistered) {
      electronBridge.removeInitialChecksListener();
    }
  },
  methods: {
    handleGlobalShortcuts: function (e) {
      const isShortcut = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === "k" || e.key === "K" || e.key === "f" || e.key === "F");
      if (!isShortcut) return;
      // Don't hijack the browser's find while editing text fields.
      const target = e.target;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        if (e.key.toLowerCase() !== "k") return;
      }
      e.preventDefault();
      const modal = Modal.getOrCreateInstance(document.getElementById("searchModal"));
      if (!modal.isShown) modal.show();
    },
    handleDocumentReadyStateChange: function () {
      if (document.readyState === "complete") {
        this.documentReady = true;
        // Fallback: hide the splash after 4.5s even if data loading hasn't finished.
        this.scheduleSplashHide(4500);
      }
    },
    scheduleSplashHide: function (delay) {
      if (this.splashTimeout !== null) return;
      this.splashTimeout = setTimeout(this.hideSplash, delay);
    },
    weekMoveLeft: function () {
      this.selected_date = parseDateId(this.selected_date).subtract(1, "d").format("YYYYMMDD");
      this.$refs.weekListContainer.scrollLeft = this.todoListWidth() * 2;
      this.$refs.weekListContainer.scroll({
        left: this.$refs.weekListContainer.scrollLeft - this.todoListWidth(),
        top: 0,
        behavior: "smooth",
      });
    },
    weekMoveRight: function () {
      this.selected_date = parseDateId(this.selected_date).add(1, "d").format("YYYYMMDD");
      this.$refs.weekListContainer.scrollLeft = 0;
      this.$refs.weekListContainer.scroll({
        left: this.$refs.weekListContainer.scrollLeft + this.todoListWidth(),
        top: 0,
        behavior: "smooth",
      });
    },
    deleteOldRepeatingEvents: function () {
      for (const event of Object.entries(this.$store.getters.repeatingEventList)) {
        if (toDayjs(event[1].end_date).isBefore(dayjs())) {
          repeatingEventRepository.remove(event[0]);
          this.$store.commit("removeRepeatingEvent", event[0]);
        }
      }
    },
    weekResetScroll: function () {
      this.$refs.weekListContainer.scrollLeft = this.todoListWidth();
    },
    customMoveRight: function () {
      this.$refs.customListContainer.scrollLeft =
        this.$refs.customListContainer.scrollLeft + this.customTodoListWidth() - 13;
    },
    customMoveLeft: function () {
      this.$refs.customListContainer.scrollLeft = this.$refs.customListContainer.scrollLeft - this.customTodoListWidth();
    },
    resetCustomList: function () {
      this.$nextTick(function () {
        this.$refs.customListContainer.scrollLeft = 0;
      });
    },
    todoListWidth: function () {
      return this.$refs.weekListContainer.clientWidth / this.columns;
    },
    customTodoListWidth: function () {
      return this.$refs.customListContainer.clientWidth / this.customColumns;
    },
    setSelectedDate: function (date) {
      this.selected_date = date;
      this.$nextTick(function () {
        document
          .getElementById("list" + date)
          .getElementsByClassName("new-todo-input")[0]
          .focus();
      });
    },
    isElectron: function () {
      return isElectron();
    },
    hideSplash: function () {
      clearTimeout(this.splashTimeout);
      this.splashTimeout = null;
      if (this.isElectron()) {
        electronBridge
          .isWindowVisible()
          .then((visible) => {
            if (visible && this.$refs.splash) {
              this.$refs.splash.hideSplash();
            }
          })
          .catch(() => {});
      } else {
        this.$refs.splash.hideSplash();
      }
      this.checksOnLoadApp();
      if (this.$store.getters.config.firstTimeOpen) {
        this.showWelcomeModal();
      }
    },
    showWelcomeModal: function () {
      let modal = Modal.getOrCreateInstance(document.getElementById("welcomeModal"), {
        backdrop: "static",
      });
      modal.show();
      this.$store.commit("updateConfig", { val: false, key: "firstTimeOpen" });
      configRepository.update(this.$store.getters.config);
    },
    compatible: function () {
      return window.IndexedDB;
    },
    resizerDblClick: function () {
      if (this.$store.getters.config.mainDividerPosition != 1) return;

      this.calendarHeight = "calc(50% - 50px)";
      this.$store.commit("updateConfig", {
        val: this.calendarHeight,
        key: "calendarHeight",
      });
      configRepository.update(this.$store.getters.config);
    },
    resizerMouseDownHandler: function (e) {
      if (this.$store.getters.config.mainDividerPosition != 1) return;

      this.resizerY = e.clientY - 50;
      document.addEventListener("mousemove", this.resizerMouseMoveHandler);
      document.addEventListener("mouseup", this.resizerMouseUpHandler);
    },
    resizerMouseMoveHandler: function (e) {
      this.calendarHeight = `${((e.clientY - 50) * 100) / this.zoom}px`;
    },
    resizerMouseUpHandler: function () {
      document.removeEventListener("mousemove", this.resizerMouseMoveHandler);
      document.removeEventListener("mouseup", this.resizerMouseUpHandler);
      this.$store.commit("updateConfig", {
        val: this.calendarHeight,
        key: "calendarHeight",
      });
      configRepository.update(this.$store.getters.config);
    },
    refreshTodayNotifications: function () {
      notifications.refreshDayNotifications(this, dayjs().format("YYYYMMDD"));
    },
    todoListMounted: function () {
      this.methodsAfterInitialLoad();
    },
    methodsAfterInitialLoad: function () {
      if (!this.initialLoadCompleted) {
        this.initialListLoaded++;
        if (this.initialListLoaded == this.initialListToLoad) {
          this.initialLoadCompleted = true;
          // Data is ready: dismiss the splash early instead of waiting the fallback timer.
          if (this.documentReady) {
            clearTimeout(this.splashTimeout);
            this.splashTimeout = null;
            this.scheduleSplashHide(300);
          }
          if (this.$store.getters.config.moveOldTasks) {
            this.moveOldTasksToToday().then(() => {
              this.refreshTodayNotifications();
              this.$store.commit("updateConfig", { val: dayjs().format("YYYYMMDD"), key: "lastDayOpened" });
              configRepository.update(this.$store.getters.config);
              if (isElectron()) this.showInitialNotification();
            });
          } else {
            this.refreshTodayNotifications();
            if (isElectron()) this.showInitialNotification();
            this.$store.commit("updateConfig", { val: dayjs().format("YYYYMMDD"), key: "lastDayOpened" });
            configRepository.update(this.$store.getters.config);
          }
        }
      }
    },
    showInitialNotification: function () {
      if (!(this.$store.getters.config.notificationOnStartup && !this.$store.getters.config.firstTimeOpen)) return;
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      setTimeout(
        function () {
          new Notification("WeekToDo", {
            body: this.initialNotificationText(),
            icon: "favicon.ico",
            silent: true,
          }).onclick = () => {
            electronBridge.showCurrentWindow();
            setTimeout(() => {
              if (document.getElementById("splashScreen")) {
                document.getElementById("splashScreen").classList.add("hiddenSplashScreen");
              }
            }, 3000);
          };
          notifications.playNotificationSound(this.$store.getters.config.notificationSound);
        }.bind(this),
        2000
      );
    },
    initialNotificationText: function () {
      let yesterdayTasks = this.$store.getters.todoLists[dayjs().subtract(1, "d").format("YYYYMMDD")];
      let todayTasks = this.$store.getters.todoLists[dayjs().format("YYYYMMDD")];

      let yesterdayPendingTasksCount = tasksHelper.pendingTasksCount(yesterdayTasks);
      let todayPendingTasksCount = tasksHelper.pendingTasksCount(todayTasks);

      if (yesterdayPendingTasksCount == 0 && todayPendingTasksCount == 0) {
        return this.$t("notifications.noPendingTasksToday");
      } else if (yesterdayPendingTasksCount == 0) {
        return this.$t("notifications.pendingTasksToday", [todayPendingTasksCount]);
      } else if (todayPendingTasksCount == 0) {
        return this.$t("notifications.pendingTasksYesterday", [yesterdayPendingTasksCount]);
      } else {
        return this.$t("notifications.pendingTasksYesterdayAndToday", [yesterdayPendingTasksCount, todayPendingTasksCount]);
      }
    },
    resetAppOnDayChange: function () {
      var x = dayjs();
      var y = dayjs().add(1, "d").startOf("day");
      var duration = dayjs.duration(y.diff(x)).asMilliseconds();

      setTimeout(
        function () {
          if (isElectron()) {
            electronBridge
              .isWindowVisible()
              .then((visible) => {
                if (!visible) window.location.reload();
              })
              .catch(() => {});
          }
          this.refreshTodayNotifications();
          this.resetAppOnDayChange();
        }.bind(this),
        duration
      );
    },
    moveOldTasksToToday: async function () {
      var todayListId = dayjs().format("YYYYMMDD");
      const lastDayOpened = parseConfigDate(this.$store.getters.config.lastDayOpened);
      if (!lastDayOpened.isValid()) return;
      let daysBefore = dayjs().startOf("day").diff(lastDayOpened.startOf("day"), "days");
      if (daysBefore <= 0) return;

      const updates = [];
      const autoReorder = this.$store.getters.config.autoReorderTasks;
      for (let i = 1; i <= daysBefore; i++) {
        let listId = dayjs().subtract(i, "d").format("YYYYMMDD");
        await this.$store.dispatch("loadTodoLists", listId);
        this.$store.commit("moveUndoneItems", { origenId: listId, destinyId: todayListId });
        updates.push([listId, this.$store.getters.todoLists[listId]]);
      }

      if (updates.length > 0) {
        if (autoReorder) {
          updates.push([todayListId, tasksHelper.reorderTasksList(this.$store.getters.todoLists[todayListId])]);
        } else {
          updates.push([todayListId, this.$store.getters.todoLists[todayListId]]);
        }
        await toDoListRepository.updateMany(updates);
      }
    },
    setDividerPosition: function (position) {
      this.$nextTick(function () {
        document.getElementById("app-container").classList.add("scrolling");
        setTimeout(() => {
          document.getElementById("app-container").classList.remove("scrolling");
        }, 400);
        this.$store.commit("updateConfig", { val: position, key: "mainDividerPosition" });
        configRepository.update(this.$store.getters.config);
      });
    },
    checkVersion: function () {
      if (version_json.version != this.$store.getters.config.version) {
        this.$store.commit("updateConfig", { val: version_json.version, key: "version" });
        configRepository.update(this.$store.getters.config);
        var toast = Toast.getOrCreateInstance(document.getElementById("versionChanges"));
        toast.show();
      }
    },
    checkForUpdates: function () {
      if (this.isElectron() && this.$store.getters.config.checkUpdates) {
        fetch("https://app.weektodo.me/version.json")
          .then((response) => response.json())
          .then((data) => this.showNewVersionToast({ data }))
          .catch((error) => console.error(error.message));
      }
    },
    handleInitialChecks: function () {
      this.checkVersion();
      this.checkForUpdates();
    },
    checksOnLoadApp: function () {
      if (this.isElectron()) {
        if (!this.initialChecksRegistered) {
          this.initialChecksRegistered = true;
          electronBridge.onInitialChecks(this.handleInitialChecks);
        }
      } else {
        this.checkVersion();
      }
    },
    showNewVersionToast: function (response) {
      if (response.data.version != version_json.version) {
        var toast = Toast.getOrCreateInstance(document.getElementById("newVersionAvailable"));
        toast.show();
      }
    },
    downloadNewVersion: function () {
      electronBridge.openExternal("https://weektodo.me");
    },
    seeChangeLog: function () {
      electronBridge.openExternal("https://weektodo.me/changelog");
    },
    syncElectronConfig: function () {
      electronBridge.setTrayContextMenuLabel({ open: this.$t("ui.open"), quit: this.$t("ui.quit") });
      electronBridge.setOpenOnStartup(this.$store.getters.config.openOnStartup);
      electronBridge.setRunInBackground(this.$store.getters.config.runInBackground);
      electronBridge.setDarkTrayIcon(this.$store.getters.config.darkTrayIcon);
    },
  },
  watch: {
    currentLanguage: function (locale) {
      setLocale(locale);
      document.documentElement.lang = locale;
    },
    dates_array: {
      immediate: true,
      handler: function (dates_array) {
        this.$store.commit("updateSelectedDates", dates_array);
      },
    },
  },
  computed: {
    dates_array: function () {
      if (!this.selected_date) return [];
      var dates_array = [parseDateId(this.selected_date).subtract(1, "d").format("YYYYMMDD"), this.selected_date];

      for (let i = 1; i < this.columns; i++) {
        dates_array.push(parseDateId(this.selected_date).add(i, "d").format("YYYYMMDD"));
      }

      if (this.$store.getters.config.startCalendarYesterday) {
        dates_array.unshift(parseDateId(this.selected_date).subtract(2, "d").format("YYYYMMDD"));
      } else {
        dates_array.push(parseDateId(this.selected_date).add(this.columns, "d").format("YYYYMMDD"));
      }

      return dates_array;
    },
    showCustomList: function () {
      return this.$store.getters.config.customList;
    },
    showCalendar: function () {
      return this.$store.getters.config.calendar;
    },
    columns: function () {
      return this.$store.getters.config.columns;
    },
    customColumns: function () {
      return this.$store.getters.config.customColumns;
    },
    zoom: function () {
      return this.$store.getters.config.zoom;
    },
    darkTheme: function () {
      return this.$store.getters.config.darkTheme;
    },
    currentLanguage: function () {
      return this.$store.getters.config.language;
    },
    resizableStyle: function () {
      if (this.showCalendar && this.showCustomList) {
        return { height: this.calendarHeight };
      } else {
        return {};
      }
    },
    selectedTodo: function () {
      if (this.$store.getters.actions.selectedTodo) {
        return this.$store.getters.actions.selectedTodo;
      }
      return null;
    },
    activeTodo: function () {
      if (this.$store.getters.activeTodo) {
        return this.$store.getters.activeTodo;
      }
      return null;
    },
    mainDividerPositionClass: function () {
      if (this.$store.getters.config.mainDividerPosition == 0) {
        return "on-bottom";
      } else if (this.$store.getters.config.mainDividerPosition == 1) {
        return "on-center";
      } else {
        return "on-top";
      }
    },
    hideTopListContainer: function () {
      if (!this.$store.getters.config.customList || !this.$store.getters.config.calendar) return false;

      return this.$store.getters.config.mainDividerPosition == 2 ? true : false;
    },
    hideBottomListContainer: function () {
      if (!this.$store.getters.config.customList || !this.$store.getters.config.calendar) return false;

      return this.$store.getters.config.mainDividerPosition == 0 ? true : false;
    },
  },
};
</script>

<style lang="scss">
@use "./assets/style/globalVars.scss" as *;

body {
  line-height: unset !important;
}

.todo-lists-container {
  display: flex;
  overflow: auto;
  min-height: 5px;
  height: 5px;
  transition: height 0.15s ease-out 0s;
  margin-top: 20px;
  margin-bottom: 25px;
  // margin-bottom: 5px;
}

.slider-btn {
  padding: 3px;
  font-size: 2rem;
  align-self: center;
  flex-grow: 0;
  margin-left: 6px;
  margin-right: 6px;
  cursor: pointer;
  transition: 0.4s cubic-bezier(0.2, 1, 0.1, 1);
}

.slider-btn:hover {
  border-radius: 6px;
  background-color: #eaecef;
}

.slider-btn:active {
  background-color: #dddfe2;
}

.v3dp__popout {
  border-radius: 7px !important;
}

.side-bar .v3dp__popout {
  margin-left: 72px;
  margin-top: 0px;
}

.todo-slider {
  flex-grow: 1;
  display: flex;
  overflow-x: hidden;
  min-height: -webkit-fill-available;
  min-height: -moz-available;
  height: fit-content;
}

@-moz-document url-prefix() {
  .todo-slider {
    min-height: -moz-available;
    height: unset;
  }
}

.slides {
  scroll-snap-type: x mandatory;
  scroll-behavior: smooth;
}

.dark-theme *::-webkit-scrollbar-thumb {
  background: #333940;
  border-radius: 5px;
}

.dark-theme *::-webkit-scrollbar-thumb:hover {
  background: #39484f;
}

.dark-theme *::-webkit-scrollbar-thumb:active {
  background: #51656f;
}

.full-screen {
  height: 100%;
  resize: unset;
}

.full-screen .todo-slider {
  margin-top: 20px;
}

/*----------------Dark Theme------------------*/
.dark-theme {
  background-color: #13171d;
  color: #c9d1d9;
}

.dark-theme input {
  background-color: #13171d;
  color: #c9d1d9;
}

.dark-theme input.form-range {
  background-color: unset;
}

.dark-theme .slider-btn:hover {
  border-radius: 6px;
  background-color: #21262d;
}

.dark-theme .slider-btn:active {
  background-color: #2a2e36;
}

.mobile {
  width: 100%;
  height: 100%;
  z-index: 999;
  position: absolute;
  padding: 20%;
}

.dark-theme .mobile {
  background-color: #13171d;
}

.compatible {
  width: 100%;
  height: 100%;
  z-index: 999;
  /*position: absolute;*/
}

.hidden-input-for-focus {
  position: absolute;
  top: -100px;
}

.main-horizontal-divider {
  z-index: 5;

  &.on-top {
    cursor: unset;

    .inner-main-horizontal-divider {
      display: none;
    }

    .divider-icons-container {
      margin-top: 5px;
      visibility: visible;
      opacity: 0.3;
    }

    .move-to-corner-down,
    .move-to-corner-up,
    .move-to-center-up {
      display: none;
    }
  }

  &.on-bottom {
    cursor: unset;

    .inner-main-horizontal-divider {
      display: none;
    }

    .divider-icons-container {
      margin-top: -25px;
      visibility: visible;
      opacity: 0.3;
    }

    .move-to-corner-up,
    .move-to-corner-down,
    .move-to-center-down {
      display: none;
    }
  }

  &.on-center {
    .move-to-center-down,
    .move-to-center-up {
      display: none;
    }
  }

  &:hover {
    .divider-icons-container {
      visibility: visible;
      opacity: 1;
    }
  }
}

.divider-icons-container {
  visibility: hidden;
  opacity: 0;
  transition: 0.4s cubic-bezier(0.2, 1, 0.1, 1);
  z-index: 6;
  position: absolute;
  right: 70px;
  margin-top: -8px;
}

.divider-icons {
  @include btn-icon;
  padding: 6px;
  background-color: white;

  &:hover {
    opacity: 1;
  }

  .dark-theme & {
    background-color: #13171d;
  }
}

.hidden-lists-container {
  height: 0px !important;
  margin: 0px;
  min-height: 0px;
}

.full-screen-divider {
  height: 100% !important;
}
</style>
