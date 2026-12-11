import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { sendEmailVerification } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { useFirebaseAuth } from "../contexts/FirebaseAuthContext";
import { auth } from "../lib/firebase";

export function FirebaseVerifyEmailPage() {
  const { user, refreshUser, signOut } = useFirebaseAuth();
  const navigate = useNavigate();

  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  if (!user) {
    return <Navigate to="/auth/signin" replace />;
  }

  if (user.emailVerified) {
    return <Navigate to="/" replace />;
  }

  async function resendEmail() {
    setBusy(true);

    try {
      if (!auth.currentUser) return;

      await sendEmailVerification(auth.currentUser);
      setMessage("Verification email sent. Check your inbox.");
    } catch {
      setMessage("Unable to send email. Please wait and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function checkVerification() {
    setBusy(true);

    try {
      const currentUser = auth.currentUser;

      if (!currentUser) return;

      await currentUser.reload();

      if (currentUser.emailVerified) {
        await currentUser.getIdToken(true);
        refreshUser();
        navigate("/", { replace: true });
      } else {
        setMessage("Your email has not been verified yet.");
      }
    } catch {
      setMessage("Unable to check verification. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md mx-auto text-center space-y-6 py-12">
      <h1 className="text-3xl font-bold text-sky-400">
        Verify Your Email
      </h1>

      <p>
        Verify your email address to continue using BibleLine.
      </p>

      <p className="text-slate-400">{user.email}</p>

      <Button onClick={resendEmail} disabled={busy}>
        Send Verification Email
      </Button>

      <Button onClick={checkVerification} disabled={busy}>
        I've Verified My Email
      </Button>

      <p role="status">{message}</p>

      <Button
        variant="ghost"
        disabled={busy}
        onClick={async () => {
          try {
            await signOut();
          } catch {
            setMessage("Unable to sign out. Please try again.");
          }
        }}
      >
        Sign Out
      </Button>
    </div>
  );
}