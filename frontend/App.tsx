import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';

import { ErrorBoundary } from './components/ErrorBoundary';
import {
  AuthProvider as SupabaseAuthProvider,
  useAuth as useSupabaseAuth,
} from './contexts/SupabaseAuthContext';
import { AuthProvider as BackendAuthProvider } from './contexts/AuthContext';
import { PCMSProvider } from './contexts/PCMSContext';

import { SupabaseHeader } from './components/SupabaseHeader';
import { HomePage } from './pages/HomePage';
import { SupabaseSignInPage } from './pages/SupabaseSignInPage';
import { SupabaseSignUpPage } from './pages/SupabaseSignUpPage';
import { GamePage } from './pages/GamePage';
import { ResultsPage } from './pages/ResultsPage';
import { ProfilePage } from './pages/ProfilePage';
import { BadgesPage } from './pages/BadgesPage';
import { SupabaseChatPage } from './pages/SupabaseChatPage';
import { FriendsPage } from './pages/FriendsPage';
import { PremiumPage } from './pages/PremiumPage';

const ROUTER_BASENAME = import.meta.env.BASE_URL ?? '/';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SupabaseAuthProvider>
          <BackendAuthProvider>
            <PCMSProvider>
              <Router basename={ROUTER_BASENAME}>
                <AppRoutes />
              </Router>
            </PCMSProvider>
          </BackendAuthProvider>
        </SupabaseAuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

// Component for protected routes that preserves intended destination
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useSupabaseAuth();
  const location = useLocation();

  if (!user) {
    // Redirect to login page with current location
    return <Navigate to="/auth/signin" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user, loading } = useSupabaseAuth();

  if (loading) {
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
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <SupabaseHeader />
      <main className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/auth/signin" element={<SupabaseSignInPage />} />
          <Route path="/auth/signup" element={<SupabaseSignUpPage />} />

          {/* Protected routes */}
          <Route path="/game" element={<ProtectedRoute><GamePage /></ProtectedRoute>} />
          <Route path="/results" element={<ProtectedRoute><ResultsPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/badges" element={<ProtectedRoute><BadgesPage /></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><SupabaseChatPage /></ProtectedRoute>} />
          <Route path="/friends" element={<ProtectedRoute><FriendsPage /></ProtectedRoute>} />
          <Route path="/premium" element={<ProtectedRoute><PremiumPage /></ProtectedRoute>} />

          {/* Redirect old routes */}
          <Route path="/sign-in" element={<Navigate to="/auth/signin" />} />
          <Route path="/sign-up" element={<Navigate to="/auth/signup" />} />
          <Route path="/login" element={<Navigate to="/auth/signin" />} />
          <Route path="/signup" element={<Navigate to="/auth/signup" />} />
        </Routes>
      </main>
      <Toaster />
    </div>
  );
}

export default App;
