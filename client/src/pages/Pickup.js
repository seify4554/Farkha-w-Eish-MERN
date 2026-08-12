import React, { useEffect, useState } from "react";
import { apiError, getAll, update } from "../api";
import { useLanguage } from "../context/LanguageContext";
import { formatDuration, secondsBetween } from "../utils/time";

export default function Pickup() {
  const { t, pick, formatDate } = useLanguage();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [busyId, setBusyId] = useState(null);

  const load = () => getAll("/orders/pickup")
    .then((data) => {
      setOrders(data);
      setError("");
    })
    .catch((err) => setError(apiError(err)));

  useEffect(() => {
    load();
    const refreshTimer = setInterval(load, 3000);
    const clockTimer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(refreshTimer);
      clearInterval(clockTimer);
    };
  }, []);

  const completeOrder = async (order) => {
    setBusyId(order._id);
    try {
      await update("/orders", order._id, { status: "Completed" });
      await load();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId(null);
    }
  };

  return <>
    <div className="pageHeader">
      <div>
        <h1>{t("Pickup / Handover")}</h1>
        <p className="muted">{t("Only orders already marked done cooking appear here. Complete an order when it is physically handed to the customer.")}</p>
      </div>
      <button type="button" className="secondary" onClick={load}>{t("Refresh")}</button>
    </div>

    {error && <div className="errorBox">{t(error)}</div>}

    <div className="pickupGrid">
      {orders.map((order) => <article className="ticket pickupTicket" key={order._id}>
        <div className="ticketHead">
          <div>
            <b>{order.orderNumber}</b>
            <small>{t("Ready")}: {formatDate(order.readyAt)}</small>
          </div>
          <span className="badge Ready">{t("Ready")}</span>
        </div>

        <div className="pickupItems">
          {order.items.map((item, index) => <div className="line" key={`${order._id}-${index}`}>
            <span>{pick(item.name || item.menuItem?.name, item.nameAr || item.menuItem?.nameAr)} × {item.quantity}</span>
            <b>{(Number(item.price || 0) * Number(item.quantity || 0)).toFixed(2)} EGP</b>
          </div>)}
        </div>

        <div className="pickupMeta">
          <div><small>{t("Cooking Time")}</small><strong>{formatDuration(order.cookingDurationSeconds)}</strong></div>
          <div><small>{t("Waiting for Customer")}</small><strong>{formatDuration(secondsBetween(order.readyAt, now))}</strong></div>
          <div><small>{t("Payment")}</small><strong>{t(order.paymentMethod)}</strong></div>
          <div><small>{t("Total")}</small><strong>{Number(order.total || 0).toFixed(2)} EGP</strong></div>
        </div>

        {order.preparedBy?.name && <p className="muted small">{t("Prepared by")}: {order.preparedBy.name}</p>}

        <button
          className="primary wide handoverButton"
          type="button"
          disabled={busyId === order._id}
          onClick={() => completeOrder(order)}
        >
          {busyId === order._id ? t("Completing...") : t("Hand to Customer & Complete")}
        </button>
      </article>)}
    </div>

    {!orders.length && <div className="panel emptyState">
      <h2>{t("No orders waiting for pickup")}</h2>
      <p className="muted">{t("When the kitchen marks an order done cooking, it will appear here automatically.")}</p>
    </div>}
  </>;
}
