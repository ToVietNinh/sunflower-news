"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { clientApiFetch, PUBLIC_API_URL, setStoredToken } from "@/lib/http";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  slug: string;
  role: string;
  avatar_url: string;
  bio: string;
  system_role: "admin" | "editor" | "author" | "reader";
  status: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isStaff: boolean;
  passwordChanged: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (name: string, email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  resetPassword: (token: string, password: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [passwordChanged, setPasswordChanged] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const res = await clientApiFetch<AuthUser>("/api/v1/auth/me");
      setUser(res.data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!PUBLIC_API_URL) setStoredToken(null);
    let cancelled = false;
    const loadUser = async () => {
      try {
        const res = await clientApiFetch<AuthUser>("/api/v1/auth/me");
        if (!cancelled) setUser(res.data);
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadUser();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const res = await clientApiFetch<{ user: AuthUser; token: string }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.data.token);
    setPasswordChanged(false);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string): Promise<AuthUser> => {
      const res = await clientApiFetch<{ user: AuthUser; token: string }>(
        "/api/v1/auth/register",
        {
          method: "POST",
          body: JSON.stringify({ name, email, password }),
        }
      );
      setStoredToken(res.data.token);
      setPasswordChanged(false);
      setUser(res.data.user);
      return res.data.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await clientApiFetch("/api/v1/auth/logout", { method: "POST" });
    } catch {
      // ignore offline error
    } finally {
      setStoredToken(null);
      setUser(null);
    }
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    await clientApiFetch("/api/v1/auth/password", {
      method: "PUT",
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
    setStoredToken(null);
    setPasswordChanged(true);
    setUser(null);
  }, []);

  const resetPassword = useCallback(async (token: string, password: string) => {
    await clientApiFetch("/api/v1/auth/reset-password", {
      method: "POST", body: JSON.stringify({ token, password }),
    });
    setStoredToken(null);
    setPasswordChanged(false);
    setUser(null);
  }, []);

  const isStaff =
    user?.system_role === "admin" ||
    user?.system_role === "editor" ||
    user?.system_role === "author";

  return (
    <AuthContext.Provider
      value={{ user, loading, isStaff, passwordChanged, login, register, logout, changePassword, resetPassword, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
