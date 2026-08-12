import React, { useEffect, useState } from "react";
import { apiError, create, getAll, remove, update } from "../api";
import CrudTable from "../components/CrudTable";
import Modal from "../components/Modal";
import { useLanguage } from "../context/LanguageContext";

export default function Recipes() {
  const { t, pick } = useLanguage();
  const [rows, setRows] = useState([]), [menu, setMenu] = useState([]), [inventory, setInventory] = useState([]), [modal, setModal] = useState(null), [error, setError] = useState("");
  const load = () => Promise.all([getAll("/recipes"), getAll("/menu"), getAll("/inventory")]).then(([a, b, c]) => { setRows(a); setMenu(b); setInventory(c); }).catch((err) => setError(apiError(err)));
  useEffect(() => { load(); }, []);

  const openCreate = () => setModal({ mode: "create", record: {}, menuItem: menu[0]?._id || "", ingredients: [{ inventoryItem: inventory[0]?._id || "", quantity: 1 }] });
  const openEdit = (record) => setModal({
    mode: "edit", record, menuItem: record.menuItem?._id || record.menuItem || "",
    ingredients: (record.ingredients || []).map((x) => ({ inventoryItem: x.inventoryItem?._id || x.inventoryItem || "", quantity: x.quantity })),
  });
  const changeIngredient = (index, key, value) => setModal((current) => ({ ...current, ingredients: current.ingredients.map((x, i) => i === index ? { ...x, [key]: value } : x) }));
  const addIngredient = () => setModal((current) => ({ ...current, ingredients: [...current.ingredients, { inventoryItem: inventory[0]?._id || "", quantity: 1 }] }));
  const dropIngredient = (index) => setModal((current) => ({ ...current, ingredients: current.ingredients.filter((_, i) => i !== index) }));

  const save = async (event) => {
    event.preventDefault(); setError("");
    const data = { menuItem: modal.menuItem, ingredients: modal.ingredients.map((x) => ({ inventoryItem: x.inventoryItem, quantity: Number(x.quantity) })) };
    if (!data.menuItem || !data.ingredients.length || data.ingredients.some((x) => !x.inventoryItem || !(x.quantity > 0))) { setError("Choose a meal and at least one valid ingredient quantity."); return; }
    try {
      if (modal.mode === "edit") await update("/recipes", modal.record._id, data); else await create("/recipes", data);
      setModal(null); load();
    } catch (err) { setError(apiError(err)); }
  };
  const deleteRow = async (id) => { if (window.confirm(t("Delete this recipe?"))) try { await remove("/recipes", id); load(); } catch (err) { setError(apiError(err)); } };

  return <>
    <div className="pageHeader"><div><h1>{t("Recipes / Stock Rules")}</h1><p className="muted">{t("Define every ingredient consumed by each menu item. Recipes take priority over direct stock links.")}</p></div><button className="primary" type="button" onClick={openCreate}>{t("Add Recipe")}</button></div>
    {error && <div className="errorBox">{t(error)}</div>}
    <CrudTable rows={rows} columns={[
      { key: "menuItem", label: t("Meal"), searchValue: (x) => `${x.menuItem?.name || ""} ${x.menuItem?.nameAr || ""}`, render: (x) => pick(x.menuItem?.name, x.menuItem?.nameAr) },
      { key: "ingredients", label: t("Ingredients"), searchValue: (x) => x.ingredients?.map((a) => `${a.inventoryItem?.name || ""} ${a.inventoryItem?.nameAr || ""}`).join(" "), render: (x) => x.ingredients?.map((a) => `${pick(a.inventoryItem?.name, a.inventoryItem?.nameAr)}: ${a.quantity} ${a.inventoryItem?.unit || ""}`).join(", ") },
    ]} onEdit={openEdit} onDelete={deleteRow} />
    {modal && <Modal title={modal.mode === "create" ? t("Add Recipe") : t("Edit Recipe")} onClose={() => setModal(null)}>
      <form onSubmit={save}>
        <label>{t("Meal")}<select value={modal.menuItem} onChange={(e) => setModal((x) => ({ ...x, menuItem: e.target.value }))} required>{menu.map((x) => <option key={x._id} value={x._id}>{pick(x.name, x.nameAr)}</option>)}</select></label>
        <h3>{t("Ingredients")}</h3>
        {modal.ingredients.map((ingredient, index) => <div className="ingredientRow" key={index}>
          <select value={ingredient.inventoryItem} onChange={(e) => changeIngredient(index, "inventoryItem", e.target.value)} required>{inventory.map((x) => <option key={x._id} value={x._id}>{pick(x.name, x.nameAr)} ({x.unit})</option>)}</select>
          <input value={ingredient.quantity} onChange={(e) => changeIngredient(index, "quantity", e.target.value)} type="number" min="0.01" step="0.01" required />
          <button className="danger" type="button" disabled={modal.ingredients.length === 1} onClick={() => dropIngredient(index)}>{t("Remove")}</button>
        </div>)}
        <button className="secondary" type="button" onClick={addIngredient}>{t("+ Add Ingredient")}</button>
        <button className="primary" type="submit">{t("Save Recipe")}</button>
      </form>
    </Modal>}
  </>;
}
