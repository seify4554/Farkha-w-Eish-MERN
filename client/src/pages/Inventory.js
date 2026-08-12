import React, { useEffect, useState } from "react";
import { apiError, create, getAll, remove, update } from "../api";
import CrudTable from "../components/CrudTable";
import Modal from "../components/Modal";
import { useLanguage } from "../context/LanguageContext";

const blank = { name: "", nameAr: "", unit: "g", quantity: 0, reorderLevel: 0, cost: 0 };

export default function Inventory() {
  const { t, pick } = useLanguage();
  const [rows, setRows] = useState([]);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const load = () => getAll("/inventory").then(setRows).catch((err) => setError(apiError(err)));
  useEffect(() => { load(); }, []);

  const save = async (event) => {
    event.preventDefault(); setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.quantity = Number(data.quantity); data.reorderLevel = Number(data.reorderLevel); data.cost = Number(data.cost);
    try {
      if (modal.mode === "edit") await update("/inventory", modal.record._id, data);
      else await create("/inventory", data);
      setModal(null); load();
    } catch (err) { setError(apiError(err)); }
  };

  const deleteRow = async (id) => {
    if (!window.confirm(t("Delete this stock item?"))) return;
    try { await remove("/inventory", id); load(); } catch (err) { setError(apiError(err)); }
  };

  return <>
    <div className="pageHeader"><div><h1>{t("Stock")}</h1><p className="muted">{t("Full CRUD for ingredients, stock levels and cost per inventory unit.")}</p></div><button className="primary" type="button" onClick={() => setModal({ mode: "create", record: blank })}>{t("Add Stock Item")}</button></div>
    {error && <div className="errorBox">{t(error)}</div>}
    <CrudTable rows={rows} columns={[
      { key: "name", label: t("Item"), searchValue: (x) => `${x.name} ${x.nameAr || ""}`, render: (x) => pick(x.name, x.nameAr) },
      { key: "nameAr", label: t("Arabic"), render: (x) => x.nameAr || "-" },
      { key: "unit", label: t("Unit") },
      { key: "quantity", label: t("Quantity") }, { key: "reorderLevel", label: t("Reorder") },
      { key: "cost", label: t("Cost / Unit"), render: (x) => `${Number(x.cost || 0).toFixed(2)} EGP / ${x.unit}` },
      { key: "state", label: t("State"), searchValue: (x) => x.quantity <= x.reorderLevel ? "low stock" : "ok", render: (x) => <span className={x.quantity <= x.reorderLevel ? "statusPill Remote" : "statusPill On-site"}>{x.quantity <= x.reorderLevel ? t("Low stock") : t("OK")}</span> },
    ]} onEdit={(record) => setModal({ mode: "edit", record })} onDelete={deleteRow} />
    {modal && <Modal title={modal.mode === "create" ? t("Add Stock Item") : t("Edit Stock Item")} onClose={() => setModal(null)}>
      <form onSubmit={save}>
        <label>{t("Name")}<input name="name" defaultValue={modal.record.name} required /></label>
        <label>{t("Arabic name")}<input name="nameAr" defaultValue={modal.record.nameAr} /></label>
        <label>{t("Unit")}<input name="unit" defaultValue={modal.record.unit} required /></label>
        <label>{t("Quantity")}<input name="quantity" type="number" min="0" step="0.01" defaultValue={modal.record.quantity} required /></label>
        <label>{t("Reorder level")}<input name="reorderLevel" type="number" min="0" step="0.01" defaultValue={modal.record.reorderLevel} required /></label>
        <label>{t("Cost per unit (EGP)")}<input name="cost" type="number" min="0" step="0.01" defaultValue={modal.record.cost} required /></label>
        <button className="primary" type="submit">{t("Save")}</button>
      </form>
    </Modal>}
  </>;
}
