import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, clearToken, saveToken, setUnauthorizedHandler } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  const handleForcedLogout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(handleForcedLogout);
    let mounted = true;
    (async () => {
      try {
        const data = await authApi.me();
        if (mounted) setUser(data.user);
      } catch {
        clearToken();
        if (mounted) setUser(null);
      } finally {
        if (mounted) setBooting(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [handleForcedLogout]);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    saveToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    saveToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const demoLogin = async () => {
    const data = await authApi.demoLogin();
    saveToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session regardless of network response
    } finally {
      clearToken();
      setUser(null);
    }
  };

  const updateProfile = async (payload) => {
    const data = await authApi.updateProfile(payload);
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{ user, booting, login, register, demoLogin, logout, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
