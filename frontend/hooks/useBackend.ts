import { useAuth } from '../contexts/AuthContext';

// Custom hook to get authenticated backend client
export function useBackend() {
  const { getAuthenticatedBackend } = useAuth();
  return getAuthenticatedBackend();
}
