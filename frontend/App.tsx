import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';

import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './contexts/SupabaseAuthContext';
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

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PCMSProvider>
          <Router>
            <AppRoutes />
          </Router>
        </PCMSProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();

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
          <Route path="/game" element={user ? <GamePage /> : <Navigate to="/auth/signin" />} />
          <Route path="/results" element={user ? <ResultsPage /> : <Navigate to="/auth/signin" />} />
          <Route path="/profile" element={user ? <ProfilePage /> : <Navigate to="/auth/signin" />} />
          <Route path="/badges" element={user ? <BadgesPage /> : <Navigate to="/auth/signin" />} />
          <Route path="/chat" element={user ? <SupabaseChatPage /> : <Navigate to="/auth/signin" />} />
          <Route path="/friends" element={user ? <FriendsPage /> : <Navigate to="/auth/signin" />} />
          <Route path="/premium" element={user ? <PremiumPage /> : <Navigate to="/auth/signin" />} />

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