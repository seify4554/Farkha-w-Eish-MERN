import React, { useEffect, useState } from "react";
import { apiError, create, getAll, remove, update } from "../api";
import CrudTable from "../components/CrudTable";
import Modal from "../components/Modal";
import { useLanguage } from "../context/LanguageContext";

const blank = { name: "", nameAr: "", description: "", price: 0, category: "", stockItem: "", stockQuantity: 0 };

export default function Menu() {
  const { t, pick } = useLanguage();
  const [rows, setRows] = useState([]), [categories, setCategories] = useState([]), [inventory, setInventory] = useState([]), [modal, setModal] = useState(null), [error, setError] = useState("");
  const load = () => Promise.all([getAll("/menu"), getAll("/categories"), getAll("/inventory")])
    .then(([a, b, c]) => { setRows(a); setCategories(b); setInventory(c); })
    .catch((err) => setError(apiError(err)));
  useEffect(() => { load(); }, []);

  const save = async (event) => {
    event.preventDefault(); setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.price = Number(data.price);
    data.stockQuantity = Number(data.stockQuantity || 0);
    if (!data.stockItem) data.stockItem = null;
    try {
      if (modal.mode === "edit") await update("/menu", modal.record._id, data); else await create("/menu", data);
      setModal(null); load();
    } catch (err) { setError(apiError(err)); }
  };
  const deleteRow = async (id) => { if (window.confirm(t("Delete this menu item?"))) try { await remove("/menu", id); load(); } catch (err) { setError(apiError(err)); } };

  const stockRule = (row) => {
    if (!row.stockItem || !(row.stockQuantity > 0)) return t("Not linked");
    return `${pick(row.stockItem.name, row.stockItem.nameAr)}: ${row.stockQuantity} ${row.stockItem.unit || ""}`;
  };

  return <>
    <div className="pageHeader"><div><h1>{t("Menu")}</h1><p className="muted">{t("Admin CRUD for products, prices and standalone stock links.")}</p></div><button className="primary" type="button" onClick={() => setModal({ mode: "create", record: blank })}>{t("Add Menu Item")}</button></div>
    {error && <div className="errorBox">{t(error)}</div>}
    <CrudTable rows={rows} columns={[
      { key: "name", label: t("Item"), searchValue: (x) => `${x.name} ${x.nameAr || ""}`, render: (x) => pick(x.name, x.nameAr) },
      { key: "nameAr", label: t("Arabic"), render: (x) => x.nameAr || "-" },
      { key: "category", label: t("Category"), searchValue: (x) => `${x.category?.name || ""} ${x.category?.nameAr || ""}`, render: (x) => pick(x.category?.name, x.category?.nameAr) },
      { key: "price", label: t("Price"), render: (x) => `${x.price} EGP` },
      { key: "stock", label: t("Direct Stock"), searchValue: (x) => `${x.stockItem?.name || ""} ${x.stockItem?.nameAr || ""}`, render: stockRule },
    ]} onEdit={(record) => setModal({ mode: "edit", record })} onDelete={deleteRow} />
    {modal && <Modal title={modal.mode === "create" ? t("Add Menu Item") : t("Edit Menu Item")} onClose={() => setModal(null)}>
      <form onSubmit={save}>
        <label>{t("Name")}<input name="name" defaultValue={modal.record.name || ""} required /></label>
        <label>{t("Arabic name")}<input name="nameAr" defaultValue={modal.record.nameAr || ""} /></label>
        <label>{t("Description")}<input name="description" defaultValue={modal.record.description || ""} /></label>
        <label>{t("Category")}<select name="category" defaultValue={modal.record.category?._id || modal.record.category || categories[0]?._id || ""} required>{categories.map((x) => <option key={x._id} value={x._id}>{pick(x.name, x.nameAr)}</option>)}</select></label>
        <label>{t("Price")}<input name="price" type="number" min="0" step="0.01" defaultValue={modal.record.price || 0} required /></label>
        <div className="stockRuleBox">
          <p className="small muted">{t("For standalone products such as soda, fries or coleslaw, link the menu item directly to stock. If a recipe exists, the recipe is used instead.")}</p>
          <label>{t("Direct stock item (optional)")}<select name="stockItem" defaultValue={modal.record.stockItem?._id || modal.record.stockItem || ""}>
            <option value="">{t("None - use recipe only")}</option>
            {inventory.map((x) => <option key={x._id} value={x._id}>{pick(x.name, x.nameAr)} ({x.unit})</option>)}
          </select></label>
          <label>{t("Quantity used per sale")}<input name="stockQuantity" type="number" min="0" step="0.01" defaultValue={modal.record.stockQuantity || 0} /></label>
        </div>
        <button className="primary" type="submit">{t("Save")}</button>
      </form>
    </Modal>}
  </>;
}
