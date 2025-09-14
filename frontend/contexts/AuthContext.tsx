import React, {
  createContext,
  useContext,
  useEffect,
  ReactNode,
  useCallback,
  useMemo,
} from 'react';
import { useAuth as useClerkAuth, useUser } from '@clerk/clerk-react';
import backend from '~backend/client';
import type { UserProfile } from '~backend/auth/auth';
import { useQuery, useQueryClient } from '@tanstack/react-query';

interface AuthContextType {
  user: UserProfile | null | undefined; // user from our DB
  isSignedIn: boolean;
  isLoading: boolean;
  getAuthenticatedBackend: () => typeof backend;
  refreshUser: () => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { getToken, isSignedIn, isLoaded: isClerkLoaded } = useClerkAuth();
  const { user: clerkUser, isLoaded: isUserLoaded } = useUser();
  const queryClient = useQueryClient();

  const authedBackend = useMemo(() => {
    return backend.with({
      auth: async () => {
        try {
          const token = await getToken();
          if (!token) return null;
          return { authorization: `Bearer ${token}` };
        } catch (error) {
          console.error('Failed to get auth token:', error);
          return null;
        }
      },
    });
  }, [getToken]);

  // Sync user with our backend when Clerk user signs in
  useEffect(() => {
    if (isSignedIn && clerkUser && isClerkLoaded && isUserLoaded) {
      const sync = async () => {
        try {
          console.log("Syncing user with backend...");
          await authedBackend.auth.syncUser();
          // Invalidate profile query to refetch
          await queryClient.invalidateQueries({ queryKey: ['userProfile'] });
          console.log("User sync complete.");
        } catch (error) {
          console.error("Failed to sync user:", error);
        }
      };
      sync();
    }
  }, [isSignedIn, clerkUser?.id, authedBackend, queryClient, isClerkLoaded, isUserLoaded]);

  // Fetch user profile from our backend
  const { data: user, isLoading: isProfileLoading, refetch } = useQuery<UserProfile | null>({
    queryKey: ['userProfile'],
    queryFn: async () => {
      if (!isSignedIn || !isClerkLoaded) return null;
      try {
        return await authedBackend.auth.getProfile();
      } catch (error) {
        console.error("Failed to fetch profile:", error);
        return null;
      }
    },
    enabled: !!isSignedIn && isClerkLoaded,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: (failureCount, error: any) => {
      // Don't retry if it's an auth error
      if (error?.code === 'unauthenticated') return false;
      return failureCount < 3;
    },
  });

  const getAuthenticatedBackend = useCallback(() => {
    return authedBackend;
  }, [authedBackend]);

  const refreshUser = useCallback(async () => {
    return refetch();
  }, [refetch]);

  const value = {
    user,
    isSignedIn: !!isSignedIn,
    isLoading: !isClerkLoaded || !isUserLoaded || (isSignedIn && isProfileLoading),
    getAuthenticatedBackend,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
