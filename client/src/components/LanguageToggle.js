import React from "react";
import { useLanguage } from "../context/LanguageContext";

export default function LanguageToggle({ compact = false }) {
  const { isArabic, toggleLanguage, t } = useLanguage();
  return <button
    type="button"
    className={`languageToggle${compact ? " compact" : ""}`}
    onClick={toggleLanguage}
    title={isArabic ? t("Switch to English") : t("Switch to Arabic")}
    aria-label={isArabic ? t("Switch to English") : t("Switch to Arabic")}
  >
    {isArabic ? "EN" : "عربي"}
  </button>;
}
