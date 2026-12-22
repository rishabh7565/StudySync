import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, prefApi } from '../services/index.js';
import { setCsrfToken } from '../services/api.js';
import { useTheme } from './ThemeContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const hydrateSession = useCallback(async () => {
    try {
      const data = await authApi.me();
      setUser(data.user);
      setPreferences(data.preferences);
      if (data.preferences?.theme) {
        setTheme(data.preferences.theme);
      }
    } catch {
      setUser(null);
      setPreferences(null);
    } finally {
      setLoading(false);
    }
  }, [setTheme]);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const register = async (payload) => {
    const data = await authApi.register(payload);
    setCsrfToken(data.csrfToken);
    setUser(data.user);
    setPreferences(data.preferences);
    if (data.preferences?.theme) setTheme(data.preferences.theme);
    return data.user;
  };

  const login = async (payload) => {
    const data = await authApi.login(payload);
    setCsrfToken(data.csrfToken);
    setUser(data.user);
    setPreferences(data.preferences);
    if (data.preferences?.theme) setTheme(data.preferences.theme);
    return data.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setCsrfToken('');
      setUser(null);
      setPreferences(null);
    }
  };

  const updateProfile = async (payload) => {
    const data = await authApi.updateProfile(payload);
    setUser(data.user);
    return data.user;
  };

  const updatePreferences = async (payload) => {
    const updated = await prefApi.update(payload);
    setPreferences(updated);
    if (payload.theme) setTheme(payload.theme);
    return updated;
  };

  const clearAuthLocal = () => {
    setCsrfToken('');
    setUser(null);
    setPreferences(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        preferences,
        loading,
        isAuthenticated: Boolean(user),
        register,
        login,
        logout,
        updateProfile,
        updatePreferences,
        refreshAuth: hydrateSession,
        clearAuthLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
