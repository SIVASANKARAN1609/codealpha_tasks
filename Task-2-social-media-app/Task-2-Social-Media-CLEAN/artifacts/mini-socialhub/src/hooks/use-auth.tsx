import { createContext, useContext, ReactNode, useEffect, useState } from "react";
import { getToken, clearToken, getCurrentUserId } from "@/lib/auth";
import { useGetMe } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import type { UserProfile } from "@workspace/api-client-react";

interface AuthContextType {
  currentUser: UserProfile | null | undefined; // undefined = loading
  isLoading: boolean;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [_, setLocation] = useLocation();
  const token = getToken();
  const userId = getCurrentUserId();
  const isAuthenticated = !!token;

  const { data: user, isLoading: isUserLoading, isError } = useGetMe({
    query: {
      enabled: isAuthenticated,
      retry: false,
    },
  });

  useEffect(() => {
    if (isError) {
      clearToken();
      setLocation("/login");
    }
  }, [isError, setLocation]);

  const logout = () => {
    clearToken();
    setLocation("/login");
  };

  const isLoading = isAuthenticated ? isUserLoading : false;
  const currentUser = isAuthenticated ? user : null;

  return (
    <AuthContext.Provider value={{ currentUser, isLoading, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
