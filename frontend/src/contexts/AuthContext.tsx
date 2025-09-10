import React, { createContext, useContext, useState } from 'react';
import { Backend } from '../api/backend.gen'; // Update path if needed

const AuthContext = createContext();

export function AuthProvider({ children }) {
  // Assume you have token state logic elsewhere, or fallback to localStorage
  const [token, setToken] = useState(localStorage.getItem('jwt'));

  // Call this after login/signup to update token
  const saveToken = (jwt) => {
    setToken(jwt);
    localStorage.setItem('jwt', jwt);
  };

  function getAuthenticatedBackend() {
    // Always get the latest token from state or localStorage
    const jwt = token || localStorage.getItem('jwt');
    return Backend.withHeaders({
      Authorization: jwt ? `Bearer ${jwt}` : '',
    });
  }

  // ...other auth logic...

  return (
    <AuthContext.Provider value={{ getAuthenticatedBackend, saveToken, token }}>
      {children}
    </AuthContext.Provider>
  );
}

// Usage in your hook:
export function useAuth() {
  return useContext(AuthContext);
}