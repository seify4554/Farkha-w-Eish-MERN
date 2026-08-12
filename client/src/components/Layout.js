import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import LanguageToggle from "./LanguageToggle";

const links = [
  { to: "/", label: "Dashboard", roles: ["Admin", "Cashier", "Chef", "Employee"] },
  { to: "/cashier", label: "Cashier", roles: ["Admin", "Cashier"] },
  { to: "/kitchen", label: "Kitchen", roles: ["Admin", "Chef"] },
  { to: "/pickup", label: "Pickup / Handover", roles: ["Admin", "Cashier", "Employee"] },
  { to: "/inventory", label: "Stock", roles: ["Admin"] },
  { to: "/finance", label: "Finance", roles: ["Admin"] },
  { to: "/menu", label: "Menu", roles: ["Admin"] },
  { to: "/orders", label: "Orders", roles: ["Admin", "Cashier", "Chef"] },
  { to: "/employees", label: "Employees", roles: ["Admin"] },
  { to: "/attendance", label: "Attendance", roles: ["Admin", "Cashier", "Chef", "Employee"] },
  { to: "/recipes", label: "Recipes", roles: ["Admin"] },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const doLogout = () => { logout(); navigate("/login"); };

  return <div className="shell">
    <aside>
      <div className="sidebarTop">
        <div className="brand">FARKHA<br/><span>و عيش</span></div>
        <LanguageToggle compact />
      </div>
      <div className="userBox">
        <strong>{user?.name}</strong>
        <span>{t(user?.role || "")}</span>
      </div>
      {links.filter((link) => link.roles.includes(user?.role)).map((link) =>
        <NavLink key={link.to} to={link.to} end={link.to === "/"}>{t(link.label)}</NavLink>
      )}
      <button className="logoutBtn" type="button" onClick={doLogout}>{t("Logout")}</button>
    </aside>
    <main>{children}</main>
  </div>;
}
