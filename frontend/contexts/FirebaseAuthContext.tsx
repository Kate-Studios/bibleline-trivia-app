import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { onAuthStateChanged } from "firebase/auth";
import type { User } from "firebase/auth";

import { auth } from "../lib/firebase";
import {
  registerUser,
  loginUser,
  logoutUser,
  resetUserPassword,
} from "../lib/firebaseAuth";

interface AuthContextType {
  user: User | null;
  loading: boolean;
refreshUser: () => void;
  signUp: typeof registerUser;
  signIn: typeof loginUser;
  signOut: typeof logoutUser;
  resetPassword: typeof resetUserPassword;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export function FirebaseAuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
const [, setProfileRevision] = useState(0);

const refreshUser = () => {
  setUser(auth.currentUser);
  setProfileRevision((previous) => previous + 1);
};
  useEffect(() => {
    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
refreshUser,
        signUp: registerUser,
        signIn: loginUser,
        signOut: logoutUser,
        resetPassword: resetUserPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useFirebaseAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useFirebaseAuth must be used within FirebaseAuthProvider"
    );
  }

  return context;
}