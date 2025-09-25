import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { ClerkProvider } from '@clerk/clerk-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ErrorBoundary } from './components/ErrorBoundary';
import { setupGlobalErrorHandling } from './utils/errorLogger';

import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PCMSProvider } from './contexts/PCMSContext';
import { clerkPublishableKey } from './config';

import { Header } from './components/Header';
import { HomePage } from './pages/HomePage';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { GamePage } from './pages/GamePage';
import { ResultsPage } from './pages/ResultsPage';
import { ProfilePage } from './pages/ProfilePage';
import { BadgesPage } from './pages/BadgesPage';
import { ChatPage } from './pages/ChatPage';
import { FriendsPage } from './pages/FriendsPage';
import { PremiumPage } from './pages/PremiumPage';
import { ErrorLogsPage } from './pages/ErrorLogsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error: any) => {
        // Don't retry if it's an auth error
        if (error?.code === 'unauthenticated' || error?.message?.includes('unauthenticated')) {
          return false;
        }
        return failureCount < 2;
      },
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

function App() {
  // Set up global error handling
  useEffect(() => {
    setupGlobalErrorHandling();
  }, []);

  // Check if Clerk publishable key is available
  if (!clerkPublishableKey) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center space-y-4 p-8">
          <h1 className="text-2xl font-bold text-red-400">Configuration Error</h1>
          <p className="text-slate-300 max-w-md">
            Missing VITE_CLERK_PUBLISHABLE_KEY environment variable.
          </p>
          <div className="text-sm text-slate-400 bg-slate-800 p-4 rounded-lg text-left">
            <p className="font-medium mb-2">To fix this:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Create a <code className="bg-slate-700 px-1 rounded">frontend/.env.local</code> file</li>
              <li>Add: <code className="bg-slate-700 px-1 rounded">VITE_CLERK_PUBLISHABLE_KEY=your_key_here</code></li>
              <li>Get your key from the <a href="https://dashboard.clerk.com" target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">Clerk Dashboard</a></li>
              <li>Restart the development server</li>
            </ol>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <ClerkProvider publishableKey={clerkPublishableKey}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <PCMSProvider>
              <Router>
                <AppRoutes />
              </Router>
            </PCMSProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ClerkProvider>
    </ErrorBoundary>
  );
}

function AppRoutes() {
  const { isSignedIn, isLoading } = useAuth();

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
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/sign-in/*" element={<SignInPage />} />
          <Route path="/sign-up/*" element={<SignUpPage />} />
          
          {/* Protected routes */}
          <Route path="/game" element={isSignedIn ? <GamePage /> : <Navigate to="/sign-in" />} />
          <Route path="/results" element={isSignedIn ? <ResultsPage /> : <Navigate to="/sign-in" />} />
          <Route path="/profile" element={isSignedIn ? <ProfilePage /> : <Navigate to="/sign-in" />} />
          <Route path="/badges" element={isSignedIn ? <BadgesPage /> : <Navigate to="/sign-in" />} />
          <Route path="/chat" element={isSignedIn ? <ChatPage /> : <Navigate to="/sign-in" />} />
          <Route path="/friends" element={isSignedIn ? <FriendsPage /> : <Navigate to="/sign-in" />} />
          <Route path="/premium" element={isSignedIn ? <PremiumPage /> : <Navigate to="/sign-in" />} />
          <Route path="/error-logs" element={isSignedIn ? <ErrorLogsPage /> : <Navigate to="/sign-in" />} />

          {/* Redirect old auth routes */}
          <Route path="/login" element={<Navigate to="/sign-in" />} />
          <Route path="/signup" element={<Navigate to="/sign-up" />} />
        </Routes>
      </main>
      <Toaster />
    </div>
  );
}

export default App;
