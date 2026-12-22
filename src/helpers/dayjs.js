import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import duration from "dayjs/plugin/duration";
import customParseFormat from "dayjs/plugin/customParseFormat";
import isoWeek from "dayjs/plugin/isoWeek";
import localizedFormat from "dayjs/plugin/localizedFormat";
import advancedFormat from "dayjs/plugin/advancedFormat";

import "dayjs/locale/es";
import "dayjs/locale/fr";
import "dayjs/locale/de";
import "dayjs/locale/it";
import "dayjs/locale/pt";
import "dayjs/locale/ru";
import "dayjs/locale/zh-cn";
import "dayjs/locale/zh-tw";
import "dayjs/locale/ar";
import "dayjs/locale/pl";
import "dayjs/locale/ja";
import "dayjs/locale/tr";
import "dayjs/locale/uk";
import "dayjs/locale/ko";
import "dayjs/locale/hi";
import "dayjs/locale/vi";
import "dayjs/locale/he";

dayjs.extend(utc);
dayjs.extend(duration);
dayjs.extend(customParseFormat);
dayjs.extend(isoWeek);
dayjs.extend(localizedFormat);
dayjs.extend(advancedFormat);

const LOCALE_MAP = {
  en: "en",
  es: "es",
  fr: "fr",
  de: "de",
  it: "it",
  pt: "pt",
  ru: "ru",
  zh_cn: "zh-cn",
  zh_tw: "zh-tw",
  ar: "ar",
  pl: "pl",
  ja: "ja",
  tr: "tr",
  uk: "uk",
  ko: "ko",
  hi: "hi",
  vi: "vi",
  he: "he",
};

export function toDayjsLocale(language) {
  return LOCALE_MAP[language] || "en";
}

function unwrapLegacyMoment(value) {
  if (value && typeof value === "object" && value._d) return value._d;
  return value;
}

export function toDayjs(value, ...args) {
  return dayjs(unwrapLegacyMoment(value), ...args);
}

export function parseDateId(dateId) {
  return dayjs(String(dateId), "YYYYMMDD");
}

export function parseConfigDate(value) {
  const raw = unwrapLegacyMoment(value);
  if (typeof raw === "string") {
    for (const format of ["YYYYMMDD", "YYYY-MM-DD"]) {
      const parsed = dayjs(raw, format, true);
      if (parsed.isValid()) return parsed;
    }
  }
  return dayjs(raw);
}

export default dayjs;
