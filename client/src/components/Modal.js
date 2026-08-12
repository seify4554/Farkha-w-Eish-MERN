import React, { useEffect } from "react";
import { useLanguage } from "../context/LanguageContext";

export default function Modal({ title, children, onClose }) {
  const { t } = useLanguage();
  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return <div className="overlay" onMouseDown={onClose} role="presentation">
    <div className="modal" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modalHead">
        <h2>{title}</h2>
        <button type="button" className="iconBtn" onClick={onClose} aria-label={t("Close")}>×</button>
      </div>
      {children}
      <button type="button" className="secondary" onClick={onClose}>{t("Cancel")}</button>
    </div>
  </div>;
}
