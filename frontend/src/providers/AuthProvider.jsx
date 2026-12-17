import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null),
    [store, setStore] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(false);
  const updateAccount = (data) => {
    setUser(data.user);
    setStore(data.store);
  };
  const checkSession = async () => {
    setLoading(true);
    setError(false);
    try {
      const { data } = await api.get("/auth/me");
      updateAccount(data);
    } catch (e) {
      if (e.response?.status === 401) {
        setUser(null);
        setStore(null);
      } else setError(true);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    checkSession();
  }, []);
  const login = async (values) => (await api.post("/auth/login", values)).data;
  const register = async (values) => (await api.post("/auth/register", values)).data;
  const verifyEmail = async (values) => {
    const { data } = await api.post("/auth/otp/verify", values);
    updateAccount(data);
  };
  const resendEmail = async (challenge) => {
    await api.post("/auth/otp/resend", { challenge });
  };
  const createStore = async (values) => {
    const { data } = await api.post("/stores", values);
    setStore(data.store);
  };
  const refreshStore = async () => {
    const { data } = await api.get("/stores/me");
    setStore(data.store);
    return data.store;
  };
  const updateStore = async (section, settings, version) => {
    const { data } = await api.patch(`/stores/settings/${section}`, {
      settings,
      version,
    });
    setStore(data.store);
    return data.store;
  };
  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (e) {
      if (e.response?.status !== 401) throw e;
    }
    setUser(null);
    setStore(null);
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        store,
        loading,
        error,
        checkSession,
        login,
        register,
        verifyEmail,
        resendEmail,
        createStore,
        refreshStore,
        updateStore,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  return useContext(AuthContext);
}
