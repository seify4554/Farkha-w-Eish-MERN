import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { apiError } from "../api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import LanguageToggle from "../components/LanguageToggle";

export default function Login() {
  const { user, login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try { await login(data.email, data.password); navigate("/"); }
    catch (err) { setError(apiError(err)); }
    finally { setBusy(false); }
  };

  return <div className="authPage">
    <div className="authCard">
      <div className="authTop"><div className="authBrand">FARKHA <span>و عيش</span></div><LanguageToggle /></div>
      <h1>{t("Staff Login")}</h1>
      <p className="muted">{t("Sign in with your staff account. Your role controls which modules you can access.")}</p>
      {error && <div className="errorBox">{t(error)}</div>}
      <form onSubmit={submit}>
        <label>{t("Email")}<input name="email" type="email" required autoComplete="email" placeholder="admin@farkha.local" /></label>
        <label>{t("Password")}<input name="password" type="password" required autoComplete="current-password" placeholder={t("Your password")} /></label>
        <button className="primary wide" disabled={busy}>{busy ? t("Signing in...") : t("Login")}</button>
      </form>
      <p className="authFoot">{t("New employee?")} <Link to="/signup">{t("Create an employee account")}</Link></p>
      <div className="demoHint"><b>{t("Demo accounts")}:</b><br/>Admin: admin@farkha.local / Admin123!<br/>Employee: employee@farkha.local / Employee123!</div>
    </div>
  </div>;
}
