import { createContext, useContext, useEffect, useState } from 'react';
import { api, jsonBody, setAccessToken } from '../api.js';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api('/auth/refresh', { method: 'POST' }, false)
      .then(data => { setAccessToken(data.accessToken); setUser(data.user); })
      .catch(() => setAccessToken(null))
      .finally(() => setLoading(false));
  }, []);
  async function login(email, password) {
    const data = await api('/auth/login', { method: 'POST', body: jsonBody({ email, password }) }, false);
    setAccessToken(data.accessToken); setUser(data.user);
  }
  async function register(name, email, password) {
    const data = await api('/auth/register', { method: 'POST', body: jsonBody({ name, email, password }) }, false);
    setAccessToken(data.accessToken); setUser(data.user);
  }
  async function logout() {
    try { await api('/auth/logout', { method: 'POST' }, false); } finally { setAccessToken(null); setUser(null); }
  }
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
