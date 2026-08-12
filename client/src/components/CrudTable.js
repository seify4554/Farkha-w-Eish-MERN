import React, { useMemo, useState } from "react";
import { useLanguage } from "../context/LanguageContext";

export default function CrudTable({ rows, columns, onEdit, onDelete, editLabel = "Edit", searchable = true }) {
  const [query, setQuery] = useState("");
  const { t } = useLanguage();
  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.toLowerCase();
    return rows.filter((row) => columns.some((column) => {
      const value = column.searchValue ? column.searchValue(row) : row[column.key];
      return String(value ?? "").toLowerCase().includes(q);
    }));
  }, [rows, columns, query]);

  return <>
    {searchable && rows.length > 0 && <input className="tableSearch" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Search records...")} />}
    <div className="tableWrap">
      <table>
        <thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}{(onEdit || onDelete) && <th>{t("Actions")}</th>}</tr></thead>
        <tbody>
          {filtered.map((row) => <tr key={row._id}>
            {columns.map((column) => <td key={column.key}>{column.render ? column.render(row) : String(row[column.key] ?? "")}</td>)}
            {(onEdit || onDelete) && <td className="actions">
              {onEdit && <button type="button" onClick={() => onEdit(row)}>{t(editLabel)}</button>}
              {onDelete && <button type="button" className="danger" onClick={() => onDelete(row._id)}>{t("Delete")}</button>}
            </td>}
          </tr>)}
          {!filtered.length && <tr><td colSpan={columns.length + ((onEdit || onDelete) ? 1 : 0)}>{t("No records found.")}</td></tr>}
        </tbody>
      </table>
    </div>
  </>;
}
