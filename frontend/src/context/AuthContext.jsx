import { createContext, useContext, useEffect, useState } from "react";
import api from "../lib/api";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!localStorage.getItem("talentflow_token")) { setLoading(false); return; }
    api.get("/auth/me").then(r => setUser(r.data.recruiter)).catch(() => localStorage.removeItem("talentflow_token")).finally(() => setLoading(false));
  }, []);
  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("talentflow_token", data.token);
    setUser(data.recruiter);
  };
  const logout = () => { localStorage.removeItem("talentflow_token"); setUser(null); };
  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
