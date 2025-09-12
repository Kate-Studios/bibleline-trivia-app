import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback
} from 'react';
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
      console.log('Creating authenticated client with token:', token.substring(0, 20) + '...');
      return backend.with({
        requestInit: {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      });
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
    if (!token) return;

    try {
      console.log('Refreshing user with token:', token.substring(0, 20) + '...');
      const authedBackend = getAuthenticatedBackend();
      const profile = await authedBackend.auth.getProfile();

      // ✅ Sanitize profile before saving
      const cleanProfile: User = {
        id: profile.id,
        username: profile.username,
        email: profile.email,
        xp: profile.xp,
        streak: profile.streak,
        isPremium: profile.isPremium,
        createdAt: profile.createdAt,
        lastPlayedAt: profile.lastPlayedAt ?? null,
      };

      setUser(cleanProfile);
      localStorage.setItem('bibleline_user', JSON.stringify(cleanProfile));
      console.log('User refreshed successfully:', cleanProfile);
    } catch (error: any) {
      console.error('Failed to refresh user:', error);
      console.error('Error details:', error.message || error);
      logout();
    }
  }, [token, getAuthenticatedBackend, logout]);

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

  useEffect(() => {
    if (token) {
      refreshUser();
    }
  }, [token, refreshUser]);

  const setAuthData = (user: User, token: string) => {
    const cleanUser: User = {
      id: user.id,
      username: user.username,
      email: user.email,
      xp: user.xp,
      streak: user.streak,
      isPremium: user.isPremium,
      createdAt: user.createdAt,
      lastPlayedAt: user.lastPlayedAt ?? null,
    };

    localStorage.setItem('bibleline_token', token);
    localStorage.setItem('bibleline_user', JSON.stringify(cleanUser));
    setUser(cleanUser);
    setToken(token);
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
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mx-auto mb-4"></div>
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        login,
        signup,
        logout,
        refreshUser,
        getAuthenticatedBackend
      }}
    >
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
