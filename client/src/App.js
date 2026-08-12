import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import Dashboard from "./pages/Dashboard";
import Cashier from "./pages/Cashier";
import Kitchen from "./pages/Kitchen";
import Pickup from "./pages/Pickup";
import Inventory from "./pages/Inventory";
import Menu from "./pages/Menu";
import Employees from "./pages/Employees";
import Attendance from "./pages/Attendance";
import Orders from "./pages/Orders";
import Recipes from "./pages/Recipes";
import Finance from "./pages/Finance";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

const roleRoute = (element, roles) => <ProtectedRoute roles={roles}>{element}</ProtectedRoute>;

function PrivateApp() {
  return <ProtectedRoute><Layout><Routes>
    <Route path="/" element={<Dashboard />} />
    <Route path="/cashier" element={roleRoute(<Cashier />, ["Admin", "Cashier"])} />
    <Route path="/kitchen" element={roleRoute(<Kitchen />, ["Admin", "Chef"])} />
    <Route path="/pickup" element={roleRoute(<Pickup />, ["Admin", "Cashier", "Employee"])} />
    <Route path="/inventory" element={roleRoute(<Inventory />, ["Admin"])} />
    <Route path="/menu" element={roleRoute(<Menu />, ["Admin"])} />
    <Route path="/orders" element={roleRoute(<Orders />, ["Admin", "Cashier", "Chef"])} />
    <Route path="/employees" element={roleRoute(<Employees />, ["Admin"])} />
    <Route path="/attendance" element={<Attendance />} />
    <Route path="/recipes" element={roleRoute(<Recipes />, ["Admin"])} />
    <Route path="/finance" element={roleRoute(<Finance />, ["Admin"])} />
    <Route path="*" element={<Dashboard />} />
  </Routes></Layout></ProtectedRoute>;
}

export default function App() {
  return <LanguageProvider><AuthProvider><BrowserRouter><Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/signup" element={<Signup />} />
    <Route path="/*" element={<PrivateApp />} />
  </Routes></BrowserRouter></AuthProvider></LanguageProvider>;
}
