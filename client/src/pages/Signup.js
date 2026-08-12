import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { apiError } from "../api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import LanguageToggle from "../components/LanguageToggle";

export default function Signup() {
  const { user, signup } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try { await signup(data); navigate("/"); }
    catch (err) { setError(apiError(err)); }
    finally { setBusy(false); }
  };

  return <div className="authPage">
    <div className="authCard">
      <div className="authTop"><div className="authBrand">FARKHA <span>و عيش</span></div><LanguageToggle /></div>
      <h1>{t("Employee Signup")}</h1>
      <p className="muted">{t("Public signup creates an Employee account only. Admin/Cashier/Chef roles are assigned by an administrator.")}</p>
      {error && <div className="errorBox">{t(error)}</div>}
      <form onSubmit={submit}>
        <label>{t("Name")}<input name="name" required /></label>
        <label>{t("Email")}<input name="email" type="email" required /></label>
        <label>{t("Phone")}<input name="phone" /></label>
        <label>{t("Password")}<input name="password" type="password" minLength="6" required /></label>
        <button className="primary wide" disabled={busy}>{busy ? t("Creating...") : t("Create account")}</button>
      </form>
      <p className="authFoot">{t("Already registered?")} <Link to="/login">{t("Back to login")}</Link></p>
    </div>
  </div>;
}
