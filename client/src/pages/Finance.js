import React, { useEffect, useMemo, useState } from "react";
import { apiError, getAll } from "../api";
import { useLanguage } from "../context/LanguageContext";

function money(value) {
  return `${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} EGP`;
}

export default function Finance() {
  const { t, language } = useLanguage();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = () => getAll("/finance/summary").then(setData).catch((err) => setError(apiError(err)));
  useEffect(() => { load(); }, []);

  const dateFormatter = useMemo(() => new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {
    year: "numeric", month: "short", day: "numeric", timeZone: "Africa/Cairo",
  }), [language]);

  const formatDateKey = (key) => {
    const [year, month, day] = String(key).split("-").map(Number);
    return dateFormatter.format(new Date(Date.UTC(year, month - 1, day, 12)));
  };

  if (error) return <><h1>{t("Profit & Finance")}</h1><div className="errorBox">{t(error)}</div></>;
  if (!data) return <><h1>{t("Profit & Finance")}</h1><div className="panel">{t("Loading finance data...")}</div></>;

  const today = data.today;
  const all = data.allTime;
  const primaryCards = [
    ["Today's Sales", money(today.revenue)],
    ["Stock Cost (COGS)", money(today.stockCost)],
    ["Today's Gross Profit", money(today.grossProfit)],
    ["Gross Margin", `${today.grossMarginPercent}%`],
    ["Completed Orders", today.completedOrders],
    ["Items Sold", today.itemsSold],
  ];

  return <>
    <div className="pageHeader">
      <div>
        <h1>{t("Profit & Finance")}</h1>
        <p className="muted">{t("See sales, ingredient cost, gross profit and daily performance from completed orders.")}</p>
      </div>
      <button className="primary" type="button" onClick={load}>{t("Refresh")}</button>
    </div>

    <h2>{t("Today")}</h2>
    <div className="cards financeCards">
      {primaryCards.map(([label, value]) => <div className="card" key={label}><small>{t(label)}</small><strong>{value}</strong></div>)}
    </div>

    <div className="financeSplit">
      <div className="panel">
        <h2>{t("Today's Breakdown")}</h2>
        <div className="metricLine"><span>{t("Cash Sales")}</span><b>{money(today.cashSales)}</b></div>
        <div className="metricLine"><span>{t("Card Sales")}</span><b>{money(today.cardSales)}</b></div>
        <div className="metricLine"><span>{t("Average Order")}</span><b>{money(today.averageOrder)}</b></div>
        <div className="metricLine"><span>{t("Current Stock Value")}</span><b>{money(data.currentStockValue)}</b></div>
      </div>
      <div className="panel">
        <h2>{t("All Time")}</h2>
        <div className="metricLine"><span>{t("Sales Revenue")}</span><b>{money(all.revenue)}</b></div>
        <div className="metricLine"><span>{t("Cost of Sold Stock")}</span><b>{money(all.stockCost)}</b></div>
        <div className="metricLine profitLine"><span>{t("Gross Profit")}</span><b>{money(all.grossProfit)}</b></div>
        <div className="metricLine"><span>{t("Gross Margin")}</span><b>{all.grossMarginPercent}%</b></div>
      </div>
    </div>

    <div className="panel">
      <h2>{t("Last 7 Days")}</h2>
      <p className="muted small">{t("Daily figures use Egypt time and include completed orders only.")}</p>
      <div className="tableWrap">
        <table className="financeTable">
          <thead><tr>
            <th>{t("Date")}</th><th>{t("Orders")}</th><th>{t("Sales Revenue")}</th><th>{t("Stock Cost")}</th><th>{t("Gross Profit")}</th><th>{t("Margin")}</th>
          </tr></thead>
          <tbody>{data.last7Days.map((day) => <tr key={day.date}>
            <td>{formatDateKey(day.date)}</td>
            <td>{day.completedOrders}</td>
            <td>{money(day.revenue)}</td>
            <td>{money(day.stockCost)}</td>
            <td className={day.grossProfit >= 0 ? "positiveMoney" : "negativeMoney"}>{money(day.grossProfit)}</td>
            <td>{day.grossMarginPercent}%</td>
          </tr>)}</tbody>
        </table>
      </div>
    </div>

    <div className="panel financeExplanation">
      <h2>{t("How profit is calculated")}</h2>
      <p>{t("Sales Revenue = total value of completed orders.")}</p>
      <p>{t("Stock Cost (COGS) = quantity of each ingredient used × its Cost per Unit in Stock.")}</p>
      <p><b>{t("Gross Profit = Sales Revenue − Stock Cost (COGS).")}</b></p>
      <p className="muted small">{t("Ingredient cost is saved as a snapshot when stock is deducted, so old profit does not change if you edit stock costs later.")}</p>
    </div>
  </>;
}
