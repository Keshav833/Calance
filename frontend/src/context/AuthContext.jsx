import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api, { clearTokens, getAccessToken, setTokens } from "../api/client";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const { data } = await api.get("/auth/me");
    setUser(data);
    return data;
  }, []);

  useEffect(() => {
    if (!getAccessToken()) {
      setLoading(false);
      return;
    }
    loadUser()
      .catch(() => clearTokens())
      .finally(() => setLoading(false));
  }, [loadUser]);

  const login = async (username, password) => {
    const { data } = await api.post("/auth/login", { username, password });
    setTokens(data);
    await loadUser();
  };

  const register = async (payload) => {
    await api.post("/auth/register", payload);
  };

  const logout = () => {
    clearTokens();
    setUser(null);
  };

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isAdmin: Boolean(user?.is_staff),
    loading,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
