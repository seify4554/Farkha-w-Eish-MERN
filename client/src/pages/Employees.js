import React, { useEffect, useState } from "react";
import { apiError, create, getAll, remove, update } from "../api";
import CrudTable from "../components/CrudTable";
import Modal from "../components/Modal";
import { useLanguage } from "../context/LanguageContext";

const blank = { name: "", email: "", phone: "", role: "Employee", active: true };

export default function Employees() {
  const { t } = useLanguage();
  const [rows, setRows] = useState([]);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const load = () => getAll("/users").then(setRows).catch((err) => setError(apiError(err)));
  useEffect(() => { load(); }, []);

  const save = async (event) => {
    event.preventDefault(); setError("");
    const form = new FormData(event.currentTarget);
    const data = Object.fromEntries(form);
    data.active = form.get("active") === "on";
    if (!data.password) delete data.password;
    try {
      if (modal.mode === "edit") await update("/users", modal.record._id, data);
      else await create("/users", data);
      setModal(null); load();
    } catch (err) { setError(apiError(err)); }
  };

  const deleteRow = async (id) => {
    if (!window.confirm(t("Delete this employee account?"))) return;
    try { await remove("/users", id); load(); } catch (err) { setError(apiError(err)); }
  };

  return <>
    <div className="pageHeader"><div><h1>{t("Employees")}</h1><p className="muted">{t("Admin-only account management. Passwords are hashed and never returned by the API.")}</p></div><button className="primary" type="button" onClick={() => setModal({ mode: "create", record: blank })}>{t("Add Employee")}</button></div>
    {error && <div className="errorBox">{t(error)}</div>}
    <CrudTable rows={rows} columns={[
      { key: "name", label: t("Name") }, { key: "email", label: t("Email") }, { key: "role", label: t("Role"), render: (x) => t(x.role) },
      { key: "phone", label: t("Phone") }, { key: "active", label: t("Active"), render: (x) => x.active ? t("Yes") : t("No") },
    ]} onEdit={(record) => setModal({ mode: "edit", record })} onDelete={deleteRow} />
    {modal && <Modal title={modal.mode === "create" ? t("Add Employee") : t("Edit Employee")} onClose={() => setModal(null)}>
      <form onSubmit={save}>
        <label>{t("Name")}<input name="name" defaultValue={modal.record.name || ""} required /></label>
        <label>{t("Email")}<input name="email" type="email" defaultValue={modal.record.email || ""} required /></label>
        <label>{t("Phone")}<input name="phone" defaultValue={modal.record.phone || ""} /></label>
        <label>{modal.mode === "create" ? t("Password") : t("New password (leave blank to keep current)")}<input name="password" type="password" minLength="6" required={modal.mode === "create"} /></label>
        <label>{t("Role")}<select name="role" defaultValue={modal.record.role || "Employee"}><option value="Admin">{t("Admin")}</option><option value="Cashier">{t("Cashier")}</option><option value="Chef">{t("Chef")}</option><option value="Employee">{t("Employee")}</option></select></label>
        <label className="checkLabel"><input name="active" type="checkbox" defaultChecked={modal.record.active !== false} /> {t("Active account")}</label>
        <button className="primary" type="submit">{t("Save")}</button>
      </form>
    </Modal>}
  </>;
}
