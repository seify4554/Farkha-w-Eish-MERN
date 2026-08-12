import React, { useEffect, useState } from "react";
import { apiError, getAll, remove } from "../api";
import CrudTable from "../components/CrudTable";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { formatDuration } from "../utils/time";

export default function Orders() {
  const { user } = useAuth();
  const { t, formatDate } = useLanguage();
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  const load = () => getAll("/orders")
    .then(setRows)
    .catch((err) => setError(apiError(err)));

  useEffect(() => { load(); }, []);

  const del = async (id) => {
    if (!window.confirm(t("Delete this order?"))) return;
    try {
      await remove("/orders", id);
      load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  return <>
    <div className="pageHeader">
      <div>
        <h1>{t("Orders")}</h1>
        <p className="muted">{t("Order history is read-only for workflow status. Kitchen marks cooking done; Pickup marks customer handover complete.")}</p>
      </div>
    </div>
    {error && <div className="errorBox">{t(error)}</div>}
    <CrudTable
      rows={rows}
      columns={[
        { key: "orderNumber", label: t("Order") },
        { key: "total", label: t("Total"), render: (order) => `${Number(order.total || 0).toFixed(2)} EGP` },
        { key: "paymentMethod", label: t("Payment"), render: (order) => t(order.paymentMethod) },
        { key: "status", label: t("Status"), render: (order) => t(order.status) },
        { key: "cookingDurationSeconds", label: t("Cooking Time"), render: (order) => order.cookingDurationSeconds == null ? "-" : formatDuration(order.cookingDurationSeconds) },
        { key: "preparedBy", label: t("Prepared by"), searchValue: (order) => order.preparedBy?.name, render: (order) => order.preparedBy?.name || "-" },
        { key: "completedBy", label: t("Handed over by"), searchValue: (order) => order.completedBy?.name, render: (order) => order.completedBy?.name || "-" },
        { key: "createdBy", label: t("Created By"), searchValue: (order) => order.createdBy?.name, render: (order) => order.createdBy?.name || "-" },
        { key: "createdAt", label: t("Created"), render: (order) => formatDate(order.createdAt) },
      ]}
      onDelete={user.role === "Admin" ? del : undefined}
    />
  </>;
}
