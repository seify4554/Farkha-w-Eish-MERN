import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("farkha_user") || "null"); }
    catch { return null; }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("farkha_token")));

  const saveSession = ({ token, user: nextUser }) => {
    localStorage.setItem("farkha_token", token);
    localStorage.setItem("farkha_user", JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const logout = () => {
    localStorage.removeItem("farkha_token");
    localStorage.removeItem("farkha_user");
    setUser(null);
  };

  useEffect(() => {
    const token = localStorage.getItem("farkha_token");
    if (!token) { setLoading(false); return; }
    api.get("/auth/me")
      .then(({ data }) => {
        localStorage.setItem("farkha_user", JSON.stringify(data.user));
        setUser(data.user);
      })
      .catch(logout)
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    saveSession(data);
    return data.user;
  };

  const signup = async (form) => {
    const { data } = await api.post("/auth/signup", form);
    saveSession(data);
    return data.user;
  };

  const value = useMemo(() => ({ user, loading, login, signup, logout }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
