import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import backend from '~backend/client';
import type { User } from '~backend/auth/auth';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  getAuthenticatedBackend: () => typeof backend;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const getAuthenticatedBackend = useCallback(() => {
    if (token) {
      return backend.with({ auth: `Bearer ${token}` });
    }
    return backend;
  }, [token]);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('bibleline_token');
    localStorage.removeItem('bibleline_user');
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) {
      return;
    }
    
    try {
      const authedBackend = getAuthenticatedBackend();
      const profile = await authedBackend.auth.getProfile();
      setUser(profile);
      localStorage.setItem('bibleline_user', JSON.stringify(profile));
    } catch (error) {
      console.error('Failed to refresh user:', error);
      logout();
    }
  }, [token, getAuthenticatedBackend, logout]);

  useEffect(() => {
    const storedToken = localStorage.getItem('bibleline_token');
    const storedUser = localStorage.getItem('bibleline_user');
    if (storedToken && storedUser) {
      setToken(storedToken);
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        // If user data is corrupt, clear it
        localStorage.removeItem('bibleline_user');
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (token) {
      refreshUser();
    }
  }, [token]);

  const login = async (email: string, password: string) => {
    const response = await backend.auth.login({ email, password });
    localStorage.setItem('bibleline_token', response.token);
    localStorage.setItem('bibleline_user', JSON.stringify(response.user));
    setUser(response.user);
    setToken(response.token);
  };

  const signup = async (username: string, email: string, password: string) => {
    const response = await backend.auth.signup({ username, email, password });
    localStorage.setItem('bibleline_token', response.token);
    localStorage.setItem('bibleline_user', JSON.stringify(response.user));
    setUser(response.user);
    setToken(response.token);
  };

  if (isLoading) {
    return <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mx-auto mb-4"></div>
        <p className="text-slate-400">Loading...</p>
      </div>
    </div>;
  }

  return (
    <AuthContext.Provider value={{
      user,
      token,
      isAuthenticated: !!user && !!token,
      login,
      signup,
      logout,
      refreshUser,
      getAuthenticatedBackend
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
