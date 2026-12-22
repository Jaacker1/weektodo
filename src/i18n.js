import { createI18n } from "vue-i18n";
import { languages } from "./assets/languages/languages.js";

export const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: "en",
  fallbackLocale: "en",
  messages: languages,
});

export function setLocale(locale) {
  if (i18n.global.locale.value !== locale) {
    i18n.global.locale.value = locale;
  }
}
