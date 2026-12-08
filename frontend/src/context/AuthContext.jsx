import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('medislot_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('medislot_token') || null);
  const [role, setRole] = useState(() => localStorage.getItem('medislot_role') || null);

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    setRole(userData?.role || null);
    localStorage.setItem('medislot_user', JSON.stringify(userData));
    localStorage.setItem('medislot_token', authToken);
    if (userData?.role) {
      localStorage.setItem('medislot_role', userData.role);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setRole(null);
    localStorage.removeItem('medislot_user');
    localStorage.removeItem('medislot_token');
    localStorage.removeItem('medislot_role');
  };

  return (
    <AuthContext.Provider value={{ user, token, role, login, logout }}>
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
