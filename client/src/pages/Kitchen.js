import React, { useEffect, useState } from "react";
import { apiError, getAll, update } from "../api";
import { useLanguage } from "../context/LanguageContext";
import { formatDuration, secondsBetween } from "../utils/time";

export default function Kitchen() {
  const { t, pick, formatDate } = useLanguage();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());

  const load = () => getAll("/orders")
    .then((data) => {
      setOrders(data.filter((order) => order.status !== "Completed"));
      setError("");
    })
    .catch((err) => setError(apiError(err)));

  useEffect(() => {
    load();
    const refreshTimer = setInterval(load, 5000);
    const clockTimer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(refreshTimer);
      clearInterval(clockTimer);
    };
  }, []);

  const changeStatus = async (order) => {
    const next = order.status === "Pending" ? "Preparing" : order.status === "Preparing" ? "Ready" : null;
    if (!next) return;
    try {
      await update("/orders", order._id, { status: next });
      await load();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const cookSeconds = (order) => {
    if (order.status === "Preparing") return secondsBetween(order.preparingStartedAt, now);
    return Number(order.cookingDurationSeconds || 0);
  };

  return <>
    <div className="pageHeader">
      <div>
        <h1>{t("Kitchen")}</h1>
        <p className="muted">{t("Kitchen staff only control cooking: start preparing, then mark the food done cooking. Customer handover is completed from Pickup.")}</p>
      </div>
    </div>

    {error && <div className="errorBox">{t(error)}</div>}

    <div className="kitchen">
      {orders.map((order) => <div className="ticket" key={order._id}>
        <div className="ticketHead">
          <b>{order.orderNumber}</b>
          <span className={`badge ${order.status}`}>{t(order.status)}</span>
        </div>

        {order.items.map((item, index) => <p key={`${order._id}-${index}`}>
          {pick(item.name || item.menuItem?.name, item.nameAr || item.menuItem?.nameAr)} × {item.quantity}
        </p>)}

        <strong>{Number(order.total || 0).toFixed(2)} EGP</strong>

        <div className="cookTimerBox">
          {order.status === "Pending" && <>
            <small>{t("Cooking Timer")}</small>
            <b>--:--</b>
            <span>{t("Timer starts when preparation begins.")}</span>
          </>}
          {order.status === "Preparing" && <>
            <small>{t("Cooking Now")}</small>
            <b className="liveTimer">{formatDuration(cookSeconds(order))}</b>
            <span>{t("Started")}: {formatDate(order.preparingStartedAt)}</span>
          </>}
          {order.status === "Ready" && <>
            <small>{t("Cooking Time")}</small>
            <b>{formatDuration(cookSeconds(order))}</b>
            <span>{t("Done cooking at")}: {formatDate(order.readyAt)}</span>
          </>}
        </div>

        {order.status === "Pending" && <button className="primary wide" type="button" onClick={() => changeStatus(order)}>
          {t("Start Preparing")}
        </button>}
        {order.status === "Preparing" && <button className="primary wide" type="button" onClick={() => changeStatus(order)}>
          {t("Done Cooking")}
        </button>}
        {order.status === "Ready" && <div className="successNote">{t("Ready for pickup. Kitchen work is finished.")}</div>}
      </div>)}

      {!orders.length && <div className="panel"><p>{t("No active kitchen orders.")}</p></div>}
    </div>
  </>;
}
