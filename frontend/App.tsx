import { FirebaseCommunityPage } from "./pages/FirebaseCommunityPage";
import { FirebaseBadgesPage } from "./pages/FirebaseBadgesPage";
import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  Link,
} from "react-router-dom";

import { Toaster } from "@/components/ui/toaster";
import {
  FirebaseAuthProvider,
  useFirebaseAuth,
} from "./contexts/FirebaseAuthContext";

import { FirebaseHeader } from "./components/FirebaseHeader";
import { HomePage } from "./pages/HomePage";
import { FirebaseSignInPage } from "./pages/FirebaseSignInPage";
import { FirebaseSignUpPage } from "./pages/FirebaseSignUpPage";
import { FirebaseForgotPasswordPage } from "./pages/FirebaseForgotPasswordPage";
import { FirebaseVerifyEmailPage } from "./pages/FirebaseVerifyEmailPage";
import { FirebaseProfilePage } from "./pages/FirebaseProfilePage";
import { FirebaseGamePage } from "./pages/FirebaseGamePage";
import { FirebaseTrustedGamePage } from "./pages/FirebaseTrustedGamePage";
import { FirebaseGameHistoryPage } from "./pages/FirebaseGameHistoryPage";
import { FirebasePricingPage } from "./pages/FirebasePricingPage";
import { FirebaseQuestionImportPage } from "./pages/FirebaseQuestionImportPage";
import { useDailySignIn } from "./hooks/useDailySignIn";
import { usingEmulators } from "./lib/firebase";

const useScoredGameplay =
  usingEmulators || import.meta.env.VITE_ENABLE_SCORED_GAMEPLAY === "true";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useFirebaseAuth();
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        to="/auth/signin"
        state={{ from: location }}
        replace
      />
    );
  }

  if (!user.emailVerified) {
    return <Navigate to="/auth/verify-email" replace />;
  }

  return <>{children}</>;
}

function MigrationPending() {
  return (
    <div className="text-center py-12 space-y-4">
      <h1 className="text-2xl font-bold">Development in Progress</h1>

      <p className="text-slate-400">
        This feature is being connected to Firebase.
      </p>

      <Link to="/" className="text-sky-400">
        Return Home
      </Link>
    </div>
  );
}

function AppRoutes() {
  const { loading, user } = useFirebaseAuth();
  useDailySignIn(useScoredGameplay && user?.emailVerified ? user.uid : undefined);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center">
        Loading BibleLine...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <FirebaseHeader />

      <main className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<HomePage showGameHistory={useScoredGameplay} />} />
          <Route path="/auth/signin" element={<FirebaseSignInPage />} />
          <Route path="/auth/signup" element={<FirebaseSignUpPage />} />
          <Route
            path="/auth/forgot-password"
            element={<FirebaseForgotPasswordPage />}
          />
          <Route
            path="/auth/verify-email"
            element={<FirebaseVerifyEmailPage />}
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <FirebaseProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/game"
            element={
              <ProtectedRoute>
                {useScoredGameplay ? (
                  <FirebaseTrustedGamePage />
                ) : (
                  <FirebaseGamePage />
                )}
              </ProtectedRoute>
            }
          />

          <Route
            path="/results"
            element={
              <ProtectedRoute>
                {useScoredGameplay ? (
                  <FirebaseGameHistoryPage />
                ) : (
                  <MigrationPending />
                )}
              </ProtectedRoute>
            }
          />

          <Route
            path="/premium"
            element={
              <ProtectedRoute>
                <FirebasePricingPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/questions"
            element={
              <ProtectedRoute>
                <FirebaseQuestionImportPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/badges"
            element={
              <ProtectedRoute>
                {useScoredGameplay ? <FirebaseBadgesPage /> : <MigrationPending />}
              </ProtectedRoute>
            }
          />

          <Route path="/community" element={<ProtectedRoute><FirebaseCommunityPage /></ProtectedRoute>} />

          {["chat", "friends"].map((path) => (
            <Route
              key={path}
              path={`/${path}`}
              element={
                <ProtectedRoute>
                  <MigrationPending />
                </ProtectedRoute>
              }
            />
          ))}

          <Route
            path="/sign-in"
            element={<Navigate to="/auth/signin" replace />}
          />
          <Route
            path="/sign-up"
            element={<Navigate to="/auth/signup" replace />}
          />
          <Route
            path="/login"
            element={<Navigate to="/auth/signin" replace />}
          />
          <Route
            path="/signup"
            element={<Navigate to="/auth/signup" replace />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Toaster />
    </div>
  );
}

export default function App() {
  return (
    <FirebaseAuthProvider>
      <Router basename={import.meta.env.BASE_URL}>
        <AppRoutes />
      </Router>
    </FirebaseAuthProvider>
  );
}