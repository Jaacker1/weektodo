import { es, enUS, fr, pt, ru, zhCN, de, it, ar, pl, zhTW, ja, tr, uk, ko, hi, vi, he } from "date-fns/locale";

const locales = {
  es,
  en: enUS,
  fr,
  pt,
  ru,
  zh_cn: zhCN,
  zh_tw: zhTW,
  de,
  it,
  ar,
  pl,
  ja,
  tr,
  uk,
  ko,
  hi,
  vi,
  he,
};

export default {
  getLanguagePack(lang) {
    return locales[lang] || null;
  },
};
