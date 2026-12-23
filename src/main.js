import { createApp } from "vue";
import App from "./App.vue";
import { store } from "./store/store";
import * as Sentry from "@sentry/vue";
import profileRepository from "./repositories/profileRepository";
import configRepository from "./repositories/configRepository";
import { i18n } from "./i18n";

import "bootstrap/js/dist/modal";
import "bootstrap/js/dist/toast";
import "bootstrap/js/dist/dropdown";
import "bootstrap/dist/css/bootstrap.min.css";

import "bootstrap-icons/font/bootstrap-icons.css";

import "./assets/style/globalVars.scss";
import "./assets/style/main.scss";
import "./assets/style/uiComponents.scss";

// Resolve the active profile before anything reads config/storage so all
// settings and data are scoped to the right profile from the first boot.
profileRepository.ensureInitialized();

const app = createApp(App);
const sentryDsn = import.meta.env.VUE_APP_SENTRY_DNS;

if (configRepository.load().reportErrors && sentryDsn) {
  Sentry.init({
    app,
    dsn: sentryDsn,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 0.1,
  });
}

app.directive("keyboard-click", {
  mounted(el) {
    if (!el.hasAttribute("role")) el.setAttribute("role", "button");
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
    el.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        el.click();
      }
    });
  },
});

app.use(store);
app.use(i18n);
app.mount("#app");
