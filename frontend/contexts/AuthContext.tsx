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

  // This function will now be the single source of truth for creating an authenticated client.
  // It relies on the `token` state, which is managed within this context.
  const getAuthenticatedBackend = useCallback(() => {
    if (token) {
      console.log('Creating authenticated client with token:', token.substring(0, 20) + '...');
      // Create a custom fetcher that adds the Authorization header to all requests
      const authFetcher = async (url: string, init?: RequestInit) => {
        const headers = new Headers(init?.headers);
        headers.set('Authorization', `Bearer ${token}`);
        console.log('Making authenticated request to:', url, 'with headers:', Object.fromEntries(headers));
        
        return fetch(url, {
          ...init,
          headers
        });
      };
      
      return backend.with({ fetcher: authFetcher });
    }
    return backend;
  }, [token]); // Dependency on `token` state ensures it's always fresh.

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('bibleline_token');
    localStorage.removeItem('bibleline_user');
  }, []);

  // This function now uses the `token` from state directly.
  // A guard clause prevents it from running if there's no token.
  const refreshUser = useCallback(async () => {
    if (!token) {
      // Guard clause: Don't attempt to refresh if there's no token.
      return;
    }
    
    try {
      console.log('Refreshing user with token:', token.substring(0, 20) + '...');
      // getAuthenticatedBackend() will now correctly use the `token` from state.
      const authedBackend = getAuthenticatedBackend();
      const profile = await authedBackend.auth.getProfile();
      setUser(profile);
      localStorage.setItem('bibleline_user', JSON.stringify(profile));
      console.log('User refreshed successfully:', profile);
    } catch (error) {
      console.error('Failed to refresh user:', error);
      // If token is invalid (e.g., expired), log the user out.
      logout();
    }
  }, [token, getAuthenticatedBackend, logout]);

  // On initial load, hydrate state from localStorage.
  useEffect(() => {
    const storedToken = localStorage.getItem('bibleline_token');
    const storedUser = localStorage.getItem('bibleline_user');
    if (storedToken) {
      setToken(storedToken);
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch {
          localStorage.removeItem('bibleline_user');
        }
      }
    }
    setIsLoading(false);
  }, []);

  // When the token changes (on login/signup or initial load), refresh user data.
  useEffect(() => {
    if (token) {
      refreshUser();
    }
  }, [token, refreshUser]);

  const setAuthData = (user: User, token: string) => {
    localStorage.setItem('bibleline_token', token);
    localStorage.setItem('bibleline_user', JSON.stringify(user));
    setUser(user);
    setToken(token); // This will trigger the useEffect to refresh the user data.
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await backend.auth.login({ email, password });
      console.log('Login successful, token received:', response.token.substring(0, 20) + '...');
      setAuthData(response.user, response.token);
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const signup = async (username: string, email: string, password: string) => {
    const response = await backend.auth.signup({ username, email, password });
    setAuthData(response.user, response.token);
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
