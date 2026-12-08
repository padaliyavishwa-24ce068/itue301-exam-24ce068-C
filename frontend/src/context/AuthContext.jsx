import { createContext, useCallback, useContext, useState } from 'react';

const STORAGE_KEY = 'swiftparcel_auth';

const AuthContext = createContext(null);

const getInitialAuth = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        customer: parsed.customer || null,
        token: parsed.token || null,
        role: parsed.role || null,
      };
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return { customer: null, token: null, role: null };
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(getInitialAuth);

  const login = useCallback(({ customer, token, role }) => {
    const resolvedRole = role || customer?.role || null;
    const nextAuth = { customer, token, role: resolvedRole };
    setAuth(nextAuth);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
  }, []);

  const logout = useCallback(() => {
    setAuth({ customer: null, token: null, role: null });
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        customer: auth.customer,
        token: auth.token,
        role: auth.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
