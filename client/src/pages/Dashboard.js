import React, { useEffect, useState } from "react";
import { getAll } from "../api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [stats, setStats] = useState({});

  useEffect(() => {
    if (user.role === "Admin") {
      Promise.all([getAll("/orders"), getAll("/inventory"), getAll("/users"), getAll("/attendance"), getAll("/finance/summary")])
        .then(([orders, inventory, users, attendance, finance]) => setStats({
          orders: orders.length,
          pending: orders.filter((x) => !["Ready", "Completed"].includes(x.status)).length,
          stock: inventory.length,
          lowStock: inventory.filter((x) => x.quantity <= x.reorderLevel).length,
          employees: users.length,
          clockedIn: attendance.filter((x) => !x.clockOut).length,
          todaySales: finance.today?.revenue || 0,
          todayProfit: finance.today?.grossProfit || 0,
        }));
    } else if (["Cashier", "Chef"].includes(user.role)) {
      getAll("/orders").then((orders) => setStats({
        orders: orders.length,
        pending: orders.filter((x) => x.status === "Pending").length,
        preparing: orders.filter((x) => x.status === "Preparing").length,
        ready: orders.filter((x) => x.status === "Ready").length,
      }));
    } else {
      Promise.all([getAll("/attendance"), getAll("/orders/pickup")]).then(([attendance, pickup]) => setStats({
        shifts: attendance.length,
        active: attendance.some((x) => !x.clockOut) ? 1 : 0,
        lastDistance: attendance[0]?.distanceMeters,
        readyForPickup: pickup.length,
      }));
    }
  }, [user.role]);

  const cards = user.role === "Admin"
    ? [["Orders", stats.orders], ["Pending Kitchen", stats.pending], ["Today's Sales", `${Number(stats.todaySales || 0).toFixed(2)} EGP`], ["Today's Gross Profit", `${Number(stats.todayProfit || 0).toFixed(2)} EGP`], ["Stock Items", stats.stock], ["Low Stock", stats.lowStock], ["Employees", stats.employees], ["Clocked In", stats.clockedIn]]
    : ["Cashier", "Chef"].includes(user.role)
      ? [["Orders", stats.orders], ["Pending", stats.pending], ["Preparing", stats.preparing], ["Ready", stats.ready]]
      : [["Ready for Pickup", stats.readyForPickup], ["My Shifts", stats.shifts], ["Clocked In", stats.active ? t("Yes") : t("No")], ["Last Distance", stats.lastDistance == null ? "-" : `${Math.round(stats.lastDistance)} m`]];

  return <>
    <div className="pageHeader"><div><h1>{t(user.role)} {t("Dashboard")}</h1><p className="muted">{t("Welcome, {name}. Your dashboard and menu are limited to your assigned role.", { name: user.name })}</p></div></div>
    <div className="cards">{cards.map(([label, value]) => <div className="card" key={label}><small>{t(label)}</small><strong>{value ?? 0}</strong></div>)}</div>
    <div className="panel"><h2>{t("Farkha w Eish Restaurant Management System")}</h2><p>{t("Manage restaurant operations with separate staff roles, secure authentication, order flow, inventory deduction, employee management and GPS attendance.")}</p></div>
  </>;
}
