import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import de from "./locales/de.json";
import en from "./locales/en.json";
import ja from "./locales/ja.json";
import zhTW from "./locales/zh-TW.json";

export const languages = [
  { code: "zh-TW", labelKey: "language.zhTW" },
  { code: "en", labelKey: "language.en" },
  { code: "ja", labelKey: "language.ja" },
  { code: "de", labelKey: "language.de" }
];

const savedLanguage = localStorage.getItem("pawpawchain-language");
const initialLanguage = languages.some((language) => language.code === savedLanguage) ? savedLanguage : "zh-TW";

i18n.use(initReactI18next).init({
  resources: {
    "zh-TW": { translation: zhTW },
    en: { translation: en },
    ja: { translation: ja },
    de: { translation: de }
  },
  lng: initialLanguage,
  fallbackLng: "zh-TW",
  supportedLngs: languages.map((language) => language.code),
  interpolation: {
    escapeValue: false
  }
});

i18n.on("languageChanged", (language) => {
  localStorage.setItem("pawpawchain-language", language);
});

export default i18n;
