import React, { createContext, useContext, useState, useCallback } from 'react';
import { Backend } from '../api/backend.gen'; // Adjust import if needed

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('jwt'));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  });

  const saveToken = useCallback((jwt) => {
    setToken(jwt);
    localStorage.setItem('jwt', jwt);
  }, []);

  const saveUser = useCallback((userData) => {
    const safeUser = {
      id: userData.id,
      email: userData.email,
      username: userData.username,
      xp: userData.xp,
      streak: userData.streak,
      isPremium: userData.isPremium,
      createdAt: userData.createdAt,
    };
    setUser(safeUser);
    localStorage.setItem('user', JSON.stringify(safeUser));
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('jwt');
    localStorage.removeItem('user');
  }, []);

  const getAuthenticatedBackend = useCallback(() => {
    const jwt = token || localStorage.getItem('jwt');
    return Backend.withHeaders({
      Authorization: jwt ? `Bearer ${jwt}` : '',
    });
  }, [token]);

  return (
    <AuthContext.Provider value={{
      token,
      user,
      saveToken,
      saveUser,
      logout,
      getAuthenticatedBackend,
      isAuthenticated: !!token
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
